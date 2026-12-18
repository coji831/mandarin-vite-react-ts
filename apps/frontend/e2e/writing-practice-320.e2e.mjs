/**
 * @file e2e/writing-practice-320.e2e.mjs
 * @description Epic 36 / Story 36-4: loads the writing-practice page at 320 px, runs one
 * trace-and-self-grade cycle, and asserts no horizontal scroll, no clipped controls and the
 * touch-target floors (28 px for controls, 44 px for the primary CTA).
 * Run with `npm run e2e` (starts the Vite dev server unless E2E_BASE_URL is set).
 * The rating call is stubbed at the network layer; no backend is needed.
 */
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const PORT = 5199;
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const VIEWPORT = { width: 320, height: 640 };
const TOUCH_MIN = 28;
const PRIMARY_MIN = 44;

async function waitForServer(url, timeoutMs = 60000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Dev server did not start at ${url}`);
}

function startServer() {
  if (process.env.E2E_BASE_URL) return null;
  return spawn("npx", ["vite", "--port", String(PORT), "--strictPort"], {
    cwd: new URL("..", import.meta.url),
    shell: true,
    stdio: "ignore",
  });
}

function stopServer(server) {
  if (!server) return;
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"]);
  else server.kill();
}

async function assertLayout(page, label) {
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const vw = doc.clientWidth;
    const controls = [
      ...document.querySelectorAll("button, svg[data-testid='trace-overlay'], canvas"),
    ]
      .filter((el) => el.getBoundingClientRect().width > 0)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          name: el.textContent?.trim() || el.getAttribute("data-testid") || el.tagName,
          tag: el.tagName,
          left: r.left,
          right: r.right,
          width: r.width,
          height: r.height,
        };
      });
    return { vw, scrollWidth: doc.scrollWidth, bodyScroll: document.body.scrollWidth, controls };
  });
  assert.ok(
    result.scrollWidth <= result.vw,
    `${label}: horizontal scroll (${result.scrollWidth} > ${result.vw})`,
  );
  assert.ok(
    result.bodyScroll <= result.vw,
    `${label}: body overflows (${result.bodyScroll} > ${result.vw})`,
  );
  for (const c of result.controls) {
    assert.ok(
      c.left >= 0 && c.right <= result.vw,
      `${label}: "${c.name}" clipped (${c.left}..${c.right} of ${result.vw})`,
    );
    if (c.tag === "BUTTON")
      assert.ok(
        c.height >= TOUCH_MIN && c.width >= TOUCH_MIN,
        `${label}: "${c.name}" target ${c.width}x${c.height} < ${TOUCH_MIN}`,
      );
  }
  return result;
}

async function primaryHeight(page, name) {
  const box = await page.getByRole("button", { name }).boundingBox();
  assert.ok(box, `primary "${name}" not found`);
  assert.ok(box.height >= PRIMARY_MIN, `primary "${name}" height ${box.height} < ${PRIMARY_MIN}`);
}

const server = startServer();
let browser;
try {
  await waitForServer(BASE_URL);
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: VIEWPORT, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  let rated = null;
  await page.route("**/v1/study/handwriting/rate", async (route) => {
    rated = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });

  await page.goto(`${BASE_URL}/learn/writing-practice?char=${encodeURIComponent("我")}`);
  await page.getByRole("button", { name: "Start tracing" }).waitFor();
  await assertLayout(page, "watch");
  await primaryHeight(page, "Start tracing");

  await page.getByRole("button", { name: "Start tracing" }).click();
  const overlay = page.getByTestId("trace-overlay");
  await overlay.waitFor();
  const box = await overlay.boundingBox();
  assert.ok(box, "overlay has a box");
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 5 });
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8, { steps: 5 });
  await page.mouse.up();
  await assertLayout(page, "trace");
  await primaryHeight(page, "Reveal reference");

  await page.getByRole("button", { name: "Reveal reference" }).click();
  await assertLayout(page, "reveal");
  await page.getByRole("button", { name: "Grade my trace" }).click();
  await assertLayout(page, "grade");
  await primaryHeight(page, "Got it");

  await page.getByRole("button", { name: "Got it" }).click();
  await page.getByText("Grade saved.").waitFor();
  assert.ok(rated, "rating request was sent");
  await assertLayout(page, "done");
  await primaryHeight(page, "Practise again");
  console.log("e2e writing-practice 320px: PASS");
} finally {
  await browser?.close();
  stopServer(server);
}
