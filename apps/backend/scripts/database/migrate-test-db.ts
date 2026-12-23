/**
 * @file apps/backend/scripts/database/migrate-test-db.ts
 * @description Apply Prisma migrations to the integration test database only.
 *
 * Reads `TEST_DATABASE_URL` (root `.env.local`, loaded by the shared `loadEnv()` helper in
 * `scripts/utils.ts`) and runs `prisma migrate deploy` in a child process whose `DATABASE_URL` is
 * that value. The shared dev database is never touched: the run refuses when `TEST_DATABASE_URL` is
 * unset or equal to `DATABASE_URL`. The URL and host are never printed; child output is redacted.
 *
 * Usage (apps/backend):
 *   npm run db:test:migrate
 */
import { spawn } from "node:child_process";
import { loadEnv } from "../utils.js";

/** Strip connection strings and the datasource host from child output before it is printed. */
function redact(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "<redacted-url>")
    .replace(/ at "[^"]*"/g, ' at "<redacted-host>"');
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

loadEnv();

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) {
  fail(
    "Failed to migrate test database: TEST_DATABASE_URL is not set. " +
      "Define TEST_DATABASE_URL in .env.local at the monorepo root (the Neon test branch).",
  );
}
if (testUrl === process.env.DATABASE_URL) {
  fail(
    "Failed to migrate test database: TEST_DATABASE_URL equals DATABASE_URL. " +
      "Refusing to migrate the shared database; point TEST_DATABASE_URL at the test branch.",
  );
}

console.log("migrating TEST_DATABASE_URL");

// `shell: true` is required for `npx` on Windows. The argument list is fixed, so no input reaches the shell.
const child = spawn("npx", ["prisma", "migrate", "deploy"], {
  env: { ...process.env, DATABASE_URL: testUrl },
  shell: true,
  stdio: ["ignore", "pipe", "pipe"],
});

let output = "";
child.stdout.on("data", (chunk: Buffer) => {
  output += chunk.toString();
});
child.stderr.on("data", (chunk: Buffer) => {
  output += chunk.toString();
});
child.on("error", (err) => {
  fail(`Failed to migrate test database: ${redact(err.message)}`);
});
child.on("close", (code) => {
  if (output.trim()) {
    process.stdout.write(redact(output));
  }
  if (code !== 0) {
    fail(
      `Failed to migrate test database: prisma migrate deploy exited with code ${code ?? "unknown"}`,
    );
  }
  console.log("test database migrations applied");
});
