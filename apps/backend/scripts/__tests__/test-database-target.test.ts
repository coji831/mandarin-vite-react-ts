/**
 * @file apps/backend/scripts/__tests__/test-database-target.test.ts
 * @description Unit tests for the test-database guard (pure, no database contact). The URL is returned
 *   only when TEST_DATABASE_URL is set and names a different database from DATABASE_URL. "Same database"
 *   compares the parsed target: Neon endpoint id (host or `options=endpoint=`), host, port and database
 *   name, so query order and the pooled host suffix do not hide a shared target. The child env carries the
 *   wrapper marker; the script-side assertion refuses unless the marker is present and DATABASE_URL names
 *   the test target. Error text names the variable and never the value.
 */
import { describe, it, expect } from "vitest";
import {
  TEST_DB_WRAPPER_MARKER,
  assertRunningOnTestDatabase,
  buildTestRunChildEnv,
  isSameDatabaseTarget,
  resolveIntegrationDatabaseUrl,
  resolveTestDatabaseUrl,
} from "../database/test-database-target.js";

const TEST_URL = "postgresql://test-branch.example.invalid/neondb";
const DEV_URL = "postgresql://dev-branch.example.invalid/neondb";

const DEV_DIRECT = "postgresql://ep-dev-1.us-east-2.aws.neon.tech/neondb?sslmode=require";
const DEV_REORDERED =
  "postgresql://ep-dev-1.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require";
const DEV_POOLED =
  "postgresql://ep-dev-1-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
const DEV_VIA_OPTIONS =
  "postgresql://test-branch.example.invalid/neondb?options=endpoint%3Dep-dev-1";
const TEST_NEON = "postgresql://ep-test-1-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require";

function messageOf(fn: () => unknown): string {
  try {
    fn();
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
  return "";
}

describe("isSameDatabaseTarget", () => {
  it("treats identical strings as the same database", () => {
    expect(isSameDatabaseTarget(DEV_DIRECT, DEV_DIRECT)).toBe(true);
  });

  it("treats the same host and database with reordered query parameters as the same database", () => {
    expect(isSameDatabaseTarget(DEV_REORDERED, DEV_DIRECT)).toBe(true);
  });

  it("treats the pooled and direct host of one Neon endpoint as the same database", () => {
    expect(isSameDatabaseTarget(DEV_POOLED, DEV_DIRECT)).toBe(true);
  });

  it("treats a URL whose options name the dev endpoint as the same database", () => {
    expect(isSameDatabaseTarget(DEV_VIA_OPTIONS, DEV_DIRECT)).toBe(true);
  });

  it("allows a different Neon endpoint", () => {
    expect(isSameDatabaseTarget(TEST_NEON, DEV_DIRECT)).toBe(false);
    expect(isSameDatabaseTarget(TEST_NEON, DEV_POOLED)).toBe(false);
  });

  it("allows different hosts with no endpoint id", () => {
    expect(isSameDatabaseTarget(TEST_URL, DEV_URL)).toBe(false);
  });

  it("refuses a host, port and database match even without a Neon endpoint id", () => {
    expect(
      isSameDatabaseTarget(
        "postgresql://127.0.0.1:5432/pinyinpal",
        "postgresql://127.0.0.1:5432/pinyinpal?sslmode=disable",
      ),
    ).toBe(true);
  });

  it("throws naming the variable, never the value, when a URL cannot be parsed", () => {
    const message = messageOf(() => isSameDatabaseTarget("not-a-url-at-all", DEV_DIRECT));
    expect(message).toContain("TEST_DATABASE_URL is not a valid connection URL");
    expect(message).not.toContain("not-a-url-at-all");
  });

  it("names TEST_DATABASE_URL, not the value, when its database name has a malformed percent-escape", () => {
    const malformed = "postgresql://host.example.invalid:5432/bad%E0%A4%A";
    const message = messageOf(() => isSameDatabaseTarget(malformed, DEV_DIRECT));
    expect(message).toContain(
      "Failed to compare database targets: TEST_DATABASE_URL has a malformed percent-escape",
    );
    expect(message).not.toContain("%E0%A4%A");
    expect(message).not.toContain("not-a-secret");
  });

  it("names DATABASE_URL, not the value, when that side has a malformed percent-escape", () => {
    const malformed = "postgresql://host.example.invalid:5432/bad%E0%A4%A";
    const message = messageOf(() => isSameDatabaseTarget(DEV_DIRECT, malformed));
    expect(message).toContain("DATABASE_URL has a malformed percent-escape");
    expect(message).not.toContain("%E0%A4%A");
    expect(message).not.toContain("not-a-secret");
  });
});

describe("resolveTestDatabaseUrl", () => {
  it("returns TEST_DATABASE_URL when it names a different database from DATABASE_URL", () => {
    expect(resolveTestDatabaseUrl({ TEST_DATABASE_URL: TEST_URL, DATABASE_URL: DEV_URL })).toBe(
      TEST_URL,
    );
    expect(resolveTestDatabaseUrl({ TEST_DATABASE_URL: TEST_NEON, DATABASE_URL: DEV_DIRECT })).toBe(
      TEST_NEON,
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

  it("uses the caller's action in the failure prefix", () => {
    expect(() => resolveTestDatabaseUrl({}, "migrate test database")).toThrow(
      /^Failed to migrate test database: TEST_DATABASE_URL is not set/,
    );
  });

  it("refuses when TEST_DATABASE_URL is identical to DATABASE_URL and never prints the value", () => {
    const message = messageOf(() =>
      resolveTestDatabaseUrl({ TEST_DATABASE_URL: DEV_URL, DATABASE_URL: DEV_URL }),
    );
    expect(message).toContain("TEST_DATABASE_URL names the same database as DATABASE_URL");
    expect(message).not.toContain(DEV_URL);
  });

  it("refuses when TEST_DATABASE_URL is the dev database under a reordered, pooled spelling", () => {
    const message = messageOf(() =>
      resolveTestDatabaseUrl({ TEST_DATABASE_URL: DEV_POOLED, DATABASE_URL: DEV_DIRECT }),
    );
    expect(message).toContain("names the same database as DATABASE_URL");
    expect(message).not.toContain("not-a-secret-dev");
    expect(message).not.toContain(DEV_POOLED);
    expect(message).not.toContain(DEV_DIRECT);
  });

  it("refuses when TEST_DATABASE_URL reaches the dev endpoint through the options parameter", () => {
    const message = messageOf(() =>
      resolveTestDatabaseUrl({ TEST_DATABASE_URL: DEV_VIA_OPTIONS, DATABASE_URL: DEV_REORDERED }),
    );
    expect(message).toContain("names the same database as DATABASE_URL");
    expect(message).not.toContain("not-a-secret");
  });
});

describe("buildTestRunChildEnv (wrapper refusal and child env)", () => {
  it("refuses when TEST_DATABASE_URL is unset, without building a child env", () => {
    const message = messageOf(() => buildTestRunChildEnv({ DATABASE_URL: DEV_URL }));
    expect(message).toContain("TEST_DATABASE_URL is not set");
  });

  it("refuses when TEST_DATABASE_URL names the same database as DATABASE_URL, without printing the value", () => {
    const message = messageOf(() =>
      buildTestRunChildEnv({ TEST_DATABASE_URL: DEV_POOLED, DATABASE_URL: DEV_DIRECT }),
    );
    expect(message).toContain("names the same database as DATABASE_URL");
    expect(message).not.toContain(DEV_POOLED);
    expect(message).not.toContain(DEV_DIRECT);
  });

  it("sets DATABASE_URL to the test URL, NODE_ENV to production, and the wrapper marker", () => {
    const childEnv = buildTestRunChildEnv({
      TEST_DATABASE_URL: TEST_URL,
      DATABASE_URL: DEV_URL,
      NODE_ENV: "development",
    });
    expect(childEnv.DATABASE_URL).toBe(TEST_URL);
    expect(childEnv.NODE_ENV).toBe("production");
    expect(childEnv[TEST_DB_WRAPPER_MARKER]).toBe("1");
  });
});

describe("assertRunningOnTestDatabase (script-side refusal)", () => {
  it("refuses a run started by hand, without the wrapper marker, even when URLs are identical", () => {
    const message = messageOf(() =>
      assertRunningOnTestDatabase({ TEST_DATABASE_URL: DEV_URL, DATABASE_URL: DEV_URL }),
    );
    expect(message).toContain(`${TEST_DB_WRAPPER_MARKER} is not set`);
    expect(message).not.toContain(DEV_URL);
  });

  it("refuses a run started by hand with the dev DATABASE_URL and the test TEST_DATABASE_URL", () => {
    const message = messageOf(() =>
      assertRunningOnTestDatabase({
        TEST_DATABASE_URL: TEST_URL,
        DATABASE_URL: DEV_URL,
        [TEST_DB_WRAPPER_MARKER]: "",
      }),
    );
    expect(message).toContain(TEST_DB_WRAPPER_MARKER);
    expect(message).not.toContain(DEV_URL);
    expect(message).not.toContain(TEST_URL);
  });

  it("refuses under the marker when TEST_DATABASE_URL is unset", () => {
    const message = messageOf(() =>
      assertRunningOnTestDatabase({ DATABASE_URL: DEV_URL, [TEST_DB_WRAPPER_MARKER]: "1" }),
    );
    expect(message).toContain("TEST_DATABASE_URL is not set");
  });

  it("refuses under the marker when DATABASE_URL is unset", () => {
    const message = messageOf(() =>
      assertRunningOnTestDatabase({ TEST_DATABASE_URL: TEST_URL, [TEST_DB_WRAPPER_MARKER]: "1" }),
    );
    expect(message).toContain("DATABASE_URL is not TEST_DATABASE_URL");
  });

  it("refuses under the marker when DATABASE_URL is the dev database", () => {
    const message = messageOf(() =>
      assertRunningOnTestDatabase({
        TEST_DATABASE_URL: TEST_NEON,
        DATABASE_URL: DEV_DIRECT,
        [TEST_DB_WRAPPER_MARKER]: "1",
      }),
    );
    expect(message).toContain("DATABASE_URL is not TEST_DATABASE_URL");
    expect(message).not.toContain(DEV_DIRECT);
    expect(message).not.toContain(TEST_NEON);
  });

  it("passes under the marker when DATABASE_URL is the test target, even under another spelling", () => {
    expect(() =>
      assertRunningOnTestDatabase({
        TEST_DATABASE_URL: TEST_NEON,
        DATABASE_URL: TEST_NEON,
        [TEST_DB_WRAPPER_MARKER]: "1",
      }),
    ).not.toThrow();
    expect(() =>
      assertRunningOnTestDatabase({
        TEST_DATABASE_URL: TEST_NEON,
        DATABASE_URL: TEST_NEON.replace("-pooler", ""),
        [TEST_DB_WRAPPER_MARKER]: "1",
      }),
    ).not.toThrow();
  });
});

describe("resolveIntegrationDatabaseUrl (tests/setup.ts binding path)", () => {
  it("binds TEST_DATABASE_URL when it names a different database", () => {
    expect(
      resolveIntegrationDatabaseUrl({ TEST_DATABASE_URL: TEST_NEON, DATABASE_URL: DEV_DIRECT }),
    ).toBe(TEST_NEON);
  });

  it("refuses a respelled URL that names the dev database, where a raw string comparison would pass", () => {
    // DEV_POOLED and DEV_DIRECT differ as strings (pooled host, reordered query) but name one database.
    expect(DEV_POOLED).not.toBe(DEV_DIRECT);
    const message = messageOf(() =>
      resolveIntegrationDatabaseUrl({ TEST_DATABASE_URL: DEV_POOLED, DATABASE_URL: DEV_DIRECT }),
    );
    expect(message).toMatch(
      /^Failed to start integration run: TEST_DATABASE_URL names the same database as DATABASE_URL/,
    );
    expect(message).not.toContain("not-a-secret-dev");
    expect(message).not.toContain(DEV_POOLED);
    expect(message).not.toContain(DEV_DIRECT);
  });

  it("refuses the dev endpoint reached through the options parameter, without printing the value", () => {
    const message = messageOf(() =>
      resolveIntegrationDatabaseUrl({
        TEST_DATABASE_URL: DEV_VIA_OPTIONS,
        DATABASE_URL: DEV_DIRECT,
      }),
    );
    expect(message).toContain(
      "Failed to start integration run: TEST_DATABASE_URL names the same database",
    );
    expect(message).not.toContain(DEV_VIA_OPTIONS);
  });

  it("refuses when TEST_DATABASE_URL is unset, naming the variable only", () => {
    expect(() => resolveIntegrationDatabaseUrl({ DATABASE_URL: DEV_DIRECT })).toThrow(
      /^Failed to start integration run: TEST_DATABASE_URL is not set/,
    );
  });
});
