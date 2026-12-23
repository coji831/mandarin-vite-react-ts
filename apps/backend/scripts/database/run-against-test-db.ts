/**
 * @file apps/backend/scripts/database/run-against-test-db.ts
 * @description Run one backend script against the disposable test database only. Loads the root
 *   `.env.local`, builds the child environment through the shared guard (`buildTestRunChildEnv`), then
 *   runs the script in a child process whose `DATABASE_URL` is the test URL and which carries the
 *   `PINYINPAL_TEST_DB_WRAPPER=1` marker that a writing script checks.
 *   `NODE_ENV=production` is the fit-srs-params ops prerequisite: the shared config
 *   (src/shared/config/index.ts) then skips the dev `.env.local` load. It does not protect the target:
 *   dotenv never overrides a variable already set, so the `DATABASE_URL` set here wins either way.
 *   Child output is redacted: no connection string or datasource host is printed.
 *
 * Usage (apps/backend):
 *   npm run db:test:run -- scripts/dev/seed-srs-fit-fixtures.ts
 *   npm run db:test:run -- scripts/dev/fit-srs-params.ts
 *
 * The fit-srs-params example is for the test branch only (a rehearsal). The scheduled ops run of that script
 * is not wrapped: it is the one ops exception, run with DATABASE_URL set explicitly.
 */
import { spawn } from "node:child_process";
import { loadEnv } from "../utils.js";
import { buildTestRunChildEnv } from "./test-database-target.js";
import { redactChildOutput } from "./redact-child-output.js";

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

let childEnv: NodeJS.ProcessEnv;
try {
  childEnv = buildTestRunChildEnv(process.env);
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}

// `shell: true` is required for `npx` on Windows. The script path comes from the developer's command line.
const child = spawn("npx", ["tsx", scriptArg, ...process.argv.slice(3)], {
  env: childEnv,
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
  fail(`Failed to run against test database: ${redactChildOutput(err.message)}`);
});
child.on("close", (code) => {
  if (output.trim()) {
    process.stdout.write(redactChildOutput(output));
  }
  if (code !== 0) {
    process.exitCode = code ?? 1;
    console.error(
      `Failed to run against test database: ${scriptArg} exited with code ${code ?? "unknown"}`,
    );
  }
});
