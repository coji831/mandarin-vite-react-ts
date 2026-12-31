#!/usr/bin/env node
/**
 * db-local.mjs - a working local database in one command, and the switch that makes it the default.
 *
 *   npm run db:local          start, migrate, seed, rebuild the audit accounts
 *   npm run db:local -- off   stop using it (remove .env.db.local); the containers keep running
 *   npm run db:local -- down  stop the containers and delete their data
 *
 * It writes `.env.db.local`, which the backend, Prisma and the tests load BEFORE `.env.local`.
 * dotenv never overwrites a variable that is already set, so while the file exists a command with
 * nothing set reaches only this machine.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_FILE = path.join(ROOT, ".env.db.local");
const url = (database) => `postgresql://app:app@localhost:5434/${database}`;

const values = {
  DATABASE_URL: url("app"),
  TEST_DATABASE_URL: url("app_test"),
  REDIS_URL: "redis://localhost:6380",
  REDIS_KEY_PREFIX: "pinyinpal:local:",
  RATE_LIMIT_OFF: "true",
};

/** With no .env.local at all, the app still needs these to start. None is a real credential. */
const placeholderAccount = '{"client_email":"local@example.invalid","private_key":"local"}';
const placeholders = {
  APP_ENV: "local",
  APP_ORIGIN: "http://localhost:5173",
  JWT_ACCESS_SECRET: "local-only-access-secret-not-for-deployment-0123456789",
  JWT_REFRESH_SECRET: "local-only-refresh-secret-not-for-deployment-0123456789",
  GCS_BUCKET_NAME: "local",
  GCS_SERVICE_ACCOUNT_JSON: placeholderAccount,
  TTS_SERVICE_ACCOUNT_JSON: placeholderAccount,
  GEMINI_API_CREDENTIALS_RAW: placeholderAccount,
};

function run(command, env = {}) {
  console.log(`> ${command}`);
  const done = spawnSync(command, {
    cwd: ROOT,
    shell: true,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (done.status !== 0) {
    console.error(`db:local failed at: ${command}`);
    process.exit(done.status ?? 1);
  }
}

const action = process.argv[2] ?? "up";
const compose = "docker compose -f compose.db.yaml";

if (action === "off") {
  fs.rmSync(ENV_FILE, { force: true });
  console.log("Removed .env.db.local. Commands read .env.local again.");
} else if (action === "down") {
  run(`${compose} down --volumes`);
  fs.rmSync(ENV_FILE, { force: true });
} else if (action === "up") {
  // The commit hooks are part of the same machine setup.
  run("git config core.hooksPath .githooks");
  run(`${compose} up -d --wait`);
  const exists = spawnSync(
    `${compose} exec -T db psql -U app -d app -At -c "select 1 from pg_database where datname = 'app_test'"`,
    { cwd: ROOT, shell: true, encoding: "utf8" },
  );
  if (exists.stdout.trim() !== "1") run(`${compose} exec -T db createdb -U app app_test`);

  const all = fs.existsSync(path.join(ROOT, ".env.local"))
    ? values
    : { ...placeholders, ...values };
  const lines = Object.entries(all).map(([key, value]) => `${key}='${value}'`);
  fs.writeFileSync(
    ENV_FILE,
    `# Written by npm run db:local. Local, disposable.\n${lines.join("\n")}\n`,
  );

  const workspace = "--workspace=@mandarin/backend";
  run("npm run build --workspace=@mandarin/shared-utils --workspace=@mandarin/srs-core");
  run(`npm run db:generate ${workspace}`, all);
  for (const database of ["app", "app_test"]) {
    const env = { ...all, DATABASE_URL: url(database), NODE_ENV: "development" };
    run(`npm run db:migrate:deploy ${workspace}`, env);
    run(`npm run db:seed ${workspace}`, env);
  }
  run(`npm run db:seed:audit ${workspace}`, { ...all, NODE_ENV: "development" });
  console.log("\nLocal database ready. It is now the default for this checkout.");
} else {
  console.error("Usage: npm run db:local [-- off | down]");
  process.exit(2);
}
