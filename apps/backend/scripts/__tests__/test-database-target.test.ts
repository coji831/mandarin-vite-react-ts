/**
 * @file apps/backend/scripts/__tests__/test-database-target.test.ts
 * @description Unit tests for the test-database guard: the URL is returned only when
 *   TEST_DATABASE_URL is set and differs from DATABASE_URL. Error text names the variable and never
 *   the value.
 */
import { describe, it, expect } from "vitest";
import { resolveTestDatabaseUrl } from "../database/test-database-target.js";

const TEST_URL = "postgresql://test-branch.example.invalid/neondb";
const DEV_URL = "postgresql://dev-branch.example.invalid/neondb";

describe("resolveTestDatabaseUrl", () => {
  it("returns TEST_DATABASE_URL when it differs from DATABASE_URL", () => {
    expect(resolveTestDatabaseUrl({ TEST_DATABASE_URL: TEST_URL, DATABASE_URL: DEV_URL })).toBe(
      TEST_URL,
    );
  });

  it("returns TEST_DATABASE_URL when DATABASE_URL is unset", () => {
    expect(resolveTestDatabaseUrl({ TEST_DATABASE_URL: TEST_URL })).toBe(TEST_URL);
  });

  it("throws when TEST_DATABASE_URL is unset, and the message names the variable only", () => {
    expect(() => resolveTestDatabaseUrl({ DATABASE_URL: DEV_URL })).toThrow(
      /Failed to run against test database: TEST_DATABASE_URL is not set/,
    );
  });

  it("throws when TEST_DATABASE_URL is empty", () => {
    expect(() => resolveTestDatabaseUrl({ TEST_DATABASE_URL: "" })).toThrow(
      /TEST_DATABASE_URL is not set/,
    );
  });

  it("refuses when TEST_DATABASE_URL equals DATABASE_URL and never prints the value", () => {
    let message = "";
    try {
      resolveTestDatabaseUrl({ TEST_DATABASE_URL: DEV_URL, DATABASE_URL: DEV_URL });
    } catch (err) {
      message = err instanceof Error ? err.message : String(err);
    }
    expect(message).toContain("TEST_DATABASE_URL equals DATABASE_URL");
    expect(message).not.toContain(DEV_URL);
  });
});
