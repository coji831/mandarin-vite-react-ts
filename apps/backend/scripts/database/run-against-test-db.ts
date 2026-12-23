/**
 * @file apps/backend/scripts/database/run-against-test-db.ts
 * @description Run one backend script against the disposable test database only. Loads the root
 *   `.env.local`, resolves `TEST_DATABASE_URL` through the shared guard, then runs the script in a
 *   child process whose `DATABASE_URL` is that value and whose `NODE_ENV` is `production`, so the
 *   shared config does not load a dev `.env.local` over the target. Child output is redacted: no
 *   connection string or datasource host is printed.
 *
 * Usage (apps/backend):
 *   npm run db:test:run -- scripts/dev/seed-srs-fit-fixtures.ts
 *   npm run db:test:run -- scripts/dev/fit-srs-params.ts
 */
import { spawn } from "node:child_process";
import { loadEnv } from "../utils.js";
import { resolveTestDatabaseUrl } from "./test-database-target.js";

/** Strip connection strings and datasource hosts from child output before it is printed. */
function redact(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "<redacted-url>")
    .replace(/ at "[^"]*"/g, ' at "<redacted-host>"');
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const scriptArg = process.argv[2];
if (!scriptArg) {
  fail(
    "Failed to run against test database: pass the script path (relative to apps/backend) as the first argument",
  );
}

loadEnv();

let testUrl: string;
try {
  testUrl = resolveTestDatabaseUrl(process.env);
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}

// `shell: true` is required for `npx` on Windows. The script path comes from the developer's command line.
const child = spawn("npx", ["tsx", scriptArg, ...process.argv.slice(3)], {
  env: { ...process.env, DATABASE_URL: testUrl, NODE_ENV: "production" },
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
  fail(`Failed to run against test database: ${redact(err.message)}`);
});
child.on("close", (code) => {
  if (output.trim()) {
    process.stdout.write(redact(output));
  }
  if (code !== 0) {
    process.exitCode = code ?? 1;
    console.error(
      `Failed to run against test database: ${scriptArg} exited with code ${code ?? "unknown"}`,
    );
  }
});
