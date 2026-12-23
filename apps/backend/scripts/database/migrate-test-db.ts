/**
 * @file apps/backend/scripts/database/migrate-test-db.ts
 * @description Apply Prisma migrations to the integration test database only.
 *
 * Reads `TEST_DATABASE_URL` (root `.env.local`, loaded by the shared `loadEnv()` helper in
 * `scripts/utils.ts`) and runs `prisma migrate deploy` in a child process whose `DATABASE_URL` is
 * that value. The shared dev database is never touched: the run refuses when `TEST_DATABASE_URL` is
 * unset or names the same database as `DATABASE_URL` (the shared guard in `test-database-target.ts`).
 * The URL and host are never printed; child output is redacted.
 *
 * Usage (apps/backend):
 *   npm run db:test:migrate
 */
import { spawn } from "node:child_process";
import { loadEnv } from "../utils.js";
import { resolveTestDatabaseUrl } from "./test-database-target.js";
import { redactChildOutput } from "./redact-child-output.js";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

loadEnv();

let testUrl: string;
try {
  testUrl = resolveTestDatabaseUrl(process.env, "migrate test database");
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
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
  fail(`Failed to migrate test database: ${redactChildOutput(err.message)}`);
});
child.on("close", (code) => {
  if (output.trim()) {
    process.stdout.write(redactChildOutput(output));
  }
  if (code !== 0) {
    fail(
      `Failed to migrate test database: prisma migrate deploy exited with code ${code ?? "unknown"}`,
    );
  }
  console.log("test database migrations applied");
});
