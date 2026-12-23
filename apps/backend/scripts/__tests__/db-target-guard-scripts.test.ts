/**
 * @file apps/backend/scripts/__tests__/db-target-guard-scripts.test.ts
 * @description Refusal branches of the two row-writing scripts (`verify/kpi-volume-harness.ts` and
 *   `dev/seed-srs-fit-fixtures.ts`). Each script is spawned with NODE_ENV=production and empty
 *   variables where a value is absent, so no .env.local is loaded and no database is contacted: every
 *   case exits at `assertRunningOnTestDatabase` before the first Prisma call. The URLs are fake, and the
 *   output must never contain them.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const WRAPPER_MARKER = "PINYINPAL_TEST_DB_WRAPPER";

const DEV_LIKE_URL = "postgresql://ep-dev-branch.example.invalid/neondb";
const TEST_LIKE_URL = "postgresql://ep-test-branch.example.invalid/neondb";

const SCRIPTS = [
  {
    label: "KPI volume harness",
    file: path.join("scripts", "verify", "kpi-volume-harness.ts"),
    failurePrefix: "Failed to run KPI volume harness:",
  },
  {
    label: "SRS fit fixture seed",
    file: path.join("scripts", "dev", "seed-srs-fit-fixtures.ts"),
    failurePrefix: "Failed to seed SRS fit fixtures:",
  },
];

interface RunResult {
  code: number | null;
  output: string;
}

/** Spawn a script with a minimal, explicit environment. An empty string counts as unset. */
function runScript(file: string, env: Record<string, string>): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--import", "tsx", file], {
      cwd: backendRoot,
      env: { ...process.env, NODE_ENV: "production", [WRAPPER_MARKER]: "", ...env },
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

describe.each(SCRIPTS)("$label refusal branches", ({ file, failurePrefix }) => {
  const scriptPath = path.join(backendRoot, file);

  it("refuses a run started by hand: wrapper marker absent, DATABASE_URL is the dev-like target", async () => {
    const result = await runScript(scriptPath, {
      DATABASE_URL: DEV_LIKE_URL,
      TEST_DATABASE_URL: TEST_LIKE_URL,
    });

    expect(result.code).toBe(1);
    expect(result.output).toContain(failurePrefix);
    expect(result.output).toContain(WRAPPER_MARKER);
    expect(result.output).not.toContain(DEV_LIKE_URL);
    expect(result.output).not.toContain(TEST_LIKE_URL);
    expect(result.output).not.toContain("not-a-secret");
  }, 60000);

  it("refuses under the wrapper marker when TEST_DATABASE_URL is unset", async () => {
    const result = await runScript(scriptPath, {
      DATABASE_URL: DEV_LIKE_URL,
      TEST_DATABASE_URL: "",
      [WRAPPER_MARKER]: "1",
    });

    expect(result.code).toBe(1);
    expect(result.output).toContain(failurePrefix);
    expect(result.output).toContain("TEST_DATABASE_URL is not set");
    expect(result.output).not.toContain(DEV_LIKE_URL);
  }, 60000);

  it("refuses under the wrapper marker when DATABASE_URL is not the test target", async () => {
    const result = await runScript(scriptPath, {
      DATABASE_URL: DEV_LIKE_URL,
      TEST_DATABASE_URL: TEST_LIKE_URL,
      [WRAPPER_MARKER]: "1",
    });

    expect(result.code).toBe(1);
    expect(result.output).toContain(failurePrefix);
    expect(result.output).toContain("DATABASE_URL is not TEST_DATABASE_URL");
    expect(result.output).not.toContain(DEV_LIKE_URL);
    expect(result.output).not.toContain(TEST_LIKE_URL);
  }, 60000);
});
