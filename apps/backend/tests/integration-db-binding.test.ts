/**
 * @file apps/backend/tests/integration-db-binding.test.ts
 * @description Unit tests for the integration helper's binding check (`getDatabaseUrl` in
 *   `tests/integration/helpers/db.ts`). Pure env reads: no database is contacted, because `getDatabaseUrl`
 *   never runs the `SELECT 1` probe. The refusal names the variables only, never their values.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getDatabaseUrl } from "./integration/helpers/db.js";

const TEST_NEON = "postgresql://ep-test-1-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require";
const DEV_DIRECT = "postgresql://ep-dev-1.us-east-2.aws.neon.tech/neondb?sslmode=require";

const saved = {
  TEST_DATABASE_URL: process.env.TEST_DATABASE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
};

function restoreEnv(name: "TEST_DATABASE_URL" | "DATABASE_URL", value: string | undefined): void {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

describe("getDatabaseUrl binding check", () => {
  beforeEach(() => {
    delete process.env.TEST_DATABASE_URL;
    delete process.env.DATABASE_URL;
  });

  afterEach(() => {
    restoreEnv("TEST_DATABASE_URL", saved.TEST_DATABASE_URL);
    restoreEnv("DATABASE_URL", saved.DATABASE_URL);
  });

  it("refuses when DATABASE_URL names a different database than TEST_DATABASE_URL, naming the variables only", () => {
    process.env.TEST_DATABASE_URL = TEST_NEON;
    process.env.DATABASE_URL = DEV_DIRECT;

    let message = "";
    try {
      getDatabaseUrl();
    } catch (err) {
      message = err instanceof Error ? err.message : String(err);
    }

    expect(message).toContain("Failed to load integration database URL");
    expect(message).toContain("DATABASE_URL names a different database than TEST_DATABASE_URL");
    expect(message).not.toContain(TEST_NEON);
    expect(message).not.toContain(DEV_DIRECT);
    expect(message).not.toContain("not-a-secret");
  });

  it("returns TEST_DATABASE_URL when DATABASE_URL names the same database under another spelling", () => {
    process.env.TEST_DATABASE_URL = TEST_NEON;
    process.env.DATABASE_URL = TEST_NEON.replace("-pooler", "");

    expect(getDatabaseUrl()).toBe(TEST_NEON);
  });

  it("returns TEST_DATABASE_URL when DATABASE_URL is unset", () => {
    process.env.TEST_DATABASE_URL = TEST_NEON;

    expect(getDatabaseUrl()).toBe(TEST_NEON);
  });

  it("throws naming TEST_DATABASE_URL only when it is unset", () => {
    expect(() => getDatabaseUrl()).toThrow(/TEST_DATABASE_URL is not set/);
  });
});
