#!/usr/bin/env node
/**
 * smoke.mjs - the real app on the local database, briefly, with nothing stubbed.
 *
 *   npm run smoke        needs `npm run db:local` first
 *
 * Starts the API and the web app, reads texts as a guest and as an audit account, opens the screens
 * and saves a picture of each under `.smoke/`, then restarts the API and does it again: a fault that
 * only a warm cache shows (word pinyin lost after a restart, epic 54) passes a fresh start.
 * It stops what it started.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API_PORT = 3090;
const WEB_PORT = 5190;
const API = `http://localhost:${API_PORT}/api/v1`;
const WEB = `http://localhost:${WEB_PORT}`;
const PICTURES = path.join(ROOT, ".smoke");

const envFile = path.join(ROOT, ".env.db.local");
if (!fs.existsSync(envFile)) {
  console.error("smoke: run `npm run db:local` first; this never runs against a shared database.");
  process.exit(2);
}
const env = {
  ...process.env,
  ...parseEnv(fs.readFileSync(envFile, "utf8")),
  PORT: String(API_PORT),
  APP_ORIGIN: WEB,
  VITE_API_URL: `http://localhost:${API_PORT}`,
};
if (new URL(env.DATABASE_URL).hostname !== "localhost") {
  console.error("smoke: DATABASE_URL is not local; refusing.");
  process.exit(2);
}

const running = new Set();

function start(command, cwd) {
  const child = spawn(command, {
    cwd: path.join(ROOT, cwd),
    shell: true,
    env,
    stdio: "ignore",
    detached: process.platform !== "win32",
  });
  running.add(child);
  return child;
}

function stop(child) {
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/T", "/F", "/PID", String(child.pid)], { stdio: "ignore" });
  } else {
    try {
      process.kill(-child.pid);
    } catch {
      // already gone
    }
  }
  running.delete(child);
}

async function waitFor(url) {
  for (let tries = 0; tries < 90; tries += 1) {
    try {
      await fetch(url);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`nothing answered at ${url}`);
}

const faults = [];
const expect = (ok, message) => {
  if (!ok) faults.push(message);
};

async function getJson(url, token) {
  const reply = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  expect(reply.ok, `${url} answered ${reply.status}`);
  return reply.ok ? (await reply.json()).data : null;
}

async function readTexts(who, token, pass) {
  const list = await getJson(`${API}/readers/passages`, token);
  const passages = Array.isArray(list) ? list : (list?.passages ?? []);
  expect(passages.length > 0, `${pass} ${who}: the text list is empty`);
  for (const { id } of passages.slice(0, 3)) {
    const passage = await getJson(`${API}/readers/passages/${id}`, token);
    const words = (passage?.sentences ?? []).flatMap((sentence) => sentence.words ?? []);
    const known = words.filter((word) => word.wordId);
    expect(known.length > 0, `${pass} ${who} ${id}: no word is linked to the dictionary`);
    const silent = known.filter((word) => !word.pinyin).length;
    expect(silent === 0, `${pass} ${who} ${id}: ${silent} word(s) have no pinyin`);
  }
  return passages;
}

async function signIn() {
  const reply = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "audit-a3@example.com", password: "Audit1234!" }),
  });
  expect(reply.ok, `sign-in answered ${reply.status}`);
  return reply.ok ? (await reply.json()).data.accessToken : undefined;
}

async function pictures(passage, pass) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
    const screens = [
      ["read-list", "/read", passage.title],
      ["reader", `/read/${passage.id}`, passage.title],
    ];
    for (const [name, route, text] of screens) {
      await page.goto(`${WEB}${route}`);
      const shown = await page
        .getByText(text)
        .first()
        .waitFor({ timeout: 20_000 })
        .then(() => true)
        .catch(() => false);
      expect(shown, `${pass} ${route}: "${text}" never appeared`);
      await page.screenshot({ path: path.join(PICTURES, `${pass}-${name}.png`), fullPage: true });
    }
  } finally {
    await browser.close();
  }
}

fs.mkdirSync(PICTURES, { recursive: true });
// A cache left by an earlier run would hide what a first read does.
spawnSync("docker compose -f compose.db.yaml exec -T redis redis-cli flushdb", {
  cwd: ROOT,
  shell: true,
  stdio: "ignore",
});

try {
  start("npx vite --port 5190 --strictPort", "apps/frontend");
  for (const pass of ["cold", "warm"]) {
    const api = start("npx tsx src/nest/main.ts", "apps/backend");
    await waitFor(`${API}/readers/passages`);
    await waitFor(WEB);
    const passages = await readTexts("guest", undefined, pass);
    await readTexts("account", await signIn(), pass);
    if (passages[0]) await pictures(passages[0], pass);
    stop(api);
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
} catch (error) {
  faults.push(error.message);
} finally {
  for (const child of running) stop(child);
}

for (const fault of faults) console.log(`FAIL ${fault}`);
console.log(faults.length ? `smoke: ${faults.length} fault(s)` : "smoke: passed (cold and warm)");
console.log(`pictures: ${path.relative(ROOT, PICTURES)}/`);
process.exit(faults.length ? 1 : 0);
