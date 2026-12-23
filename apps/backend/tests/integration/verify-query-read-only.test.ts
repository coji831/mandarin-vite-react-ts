/**
 * @file apps/backend/tests/integration/verify-query-read-only.test.ts
 * @description `scripts/verify/query.ts` must not let its input leave the READ ONLY transaction.
 *   The payloads change no data even if the guard fails.
 */

import { describe, it, expect, afterAll } from "vitest";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
const backendRoot = fileURLToPath(new URL("../../", import.meta.url));
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-query-"));

function runQuery(
  sql: string,
  env: Record<string, string> = {},
): { status: number | null; stdout: string; stderr: string } {
  const file = path.join(workDir, "statement.sql");
  fs.writeFileSync(file, sql, "utf8");
  return spawnSync(process.execPath, ["--import", "tsx", "scripts/verify/query.ts", file], {
    cwd: backendRoot,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

describe.skipIf(!db.available)("verify/query.ts read-only guard", () => {
  afterAll(async () => {
    fs.rmSync(workDir, { recursive: true, force: true });
    await disconnectDatabase();
  });

  it("prints the rows of a single SELECT", () => {
    const result = runQuery("SELECT 1 AS one");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('"one": 1');
  });

  it("rejects a file holding more than one statement", () => {
    const result = runQuery("COMMIT; SELECT 1");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("cannot insert multiple commands");
  });

  it("rejects a write", () => {
    const result = runQuery('UPDATE "ActivityEvent" SET "id" = "id" WHERE false');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("read-only transaction");
  });

  it.each(["UTC", "Asia/Tokyo", "America/Los_Angeles"])(
    "returns timestamp and date values unshifted when the machine timezone is %s",
    (timezone) => {
      const sql = "SELECT TIMESTAMP '2026-12-22 10:30:00' AS ts, DATE '2026-12-22' AS d";
      const result = runQuery(sql, { TZ: timezone });
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual([{ ts: "2026-12-22 10:30:00", d: "2026-12-22" }]);
    },
  );
});
