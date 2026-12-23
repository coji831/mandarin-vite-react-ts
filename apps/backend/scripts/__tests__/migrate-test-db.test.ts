/**
 * @file apps/backend/scripts/__tests__/migrate-test-db.test.ts
 * @description Refusal branches of `scripts/database/migrate-test-db.ts`. Both cases exit before
 *   `prisma migrate deploy` is spawned, so no database is contacted. The URLs are fake local values,
 *   and the test asserts that the URL value never appears in the script's output.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const scriptPath = path.join(backendRoot, "scripts", "database", "migrate-test-db.ts");

interface RunResult {
  code: number | null;
  output: string;
}

/** Run the script with an explicit env. An empty string is kept by dotenv (no override), so it counts as unset. */
function runMigrateScript(env: Record<string, string>): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--import", "tsx", scriptPath], {
      cwd: backendRoot,
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, output }));
  });
}

describe("db:test:migrate refusal branches", () => {
  it("refuses when TEST_DATABASE_URL is unset or empty", async () => {
    const result = await runMigrateScript({ TEST_DATABASE_URL: "" });

    expect(result.code).toBe(1);
    expect(result.output).toContain(
      "Failed to migrate test database: TEST_DATABASE_URL is not set.",
    );
  }, 30000);

  it("refuses when TEST_DATABASE_URL equals DATABASE_URL, without printing the value", async () => {
    const sharedUrl = "postgresql://127.0.0.1:1/shared_db";
    const result = await runMigrateScript({
      TEST_DATABASE_URL: sharedUrl,
      DATABASE_URL: sharedUrl,
    });

    expect(result.code).toBe(1);
    expect(result.output).toContain(
      "Failed to migrate test database: TEST_DATABASE_URL names the same database as DATABASE_URL",
    );
    expect(result.output).not.toContain(sharedUrl);
    expect(result.output).not.toContain("not-a-secret");
  }, 30000);
});
