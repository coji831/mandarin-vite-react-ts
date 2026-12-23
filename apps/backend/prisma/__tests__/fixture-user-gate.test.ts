/**
 * @file apps/backend/prisma/__tests__/fixture-user-gate.test.ts
 * @description Unit tests for the seed's fixture-user gate (pure, no database contact).
 *
 * Covers:
 *   - (a) the verified test-target wrapper run (marker set, DATABASE_URL names the test branch) creates the
 *     fixture users even though the wrapper sets NODE_ENV=production.
 *   - (b) a run with no wrapper marker and NODE_ENV=production skips the fixture users, so a real production
 *     database never receives fixture accounts.
 *   - (c) a run with no wrapper marker and an explicit NODE_ENV of development or test creates them.
 *   - (d) default-deny: no marker and NODE_ENV unset (or any other value) skips them, with no production
 *     name needed. The same rule gates the LIVE release-flag ON rows.
 *   - refusals: a marker run whose DATABASE_URL is not the test branch, or whose TEST_DATABASE_URL is unset,
 *     throws, and the message names variables only, never a connection value.
 *   - seed wiring: the seed step 26 gate calls this rule instead of testing NODE_ENV alone.
 */
import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { shouldCreateFixtureUsers } from "../fixture-user-gate.js";
import { TEST_DB_WRAPPER_MARKER } from "../../scripts/database/test-database-target.js";

const TEST_URL = "postgresql://ep-test-1-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require";
const DEV_URL = "postgresql://ep-dev-1.us-east-2.aws.neon.tech/neondb?sslmode=require";

function messageOf(fn: () => unknown): string {
  try {
    fn();
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
  return "";
}

describe("shouldCreateFixtureUsers: (a) verified test-target wrapper run", () => {
  it("creates the fixture users when the wrapper marker is set and DATABASE_URL is the test branch", () => {
    const env: NodeJS.ProcessEnv = {
      NODE_ENV: "production",
      [TEST_DB_WRAPPER_MARKER]: "1",
      TEST_DATABASE_URL: TEST_URL,
      DATABASE_URL: TEST_URL,
    };
    expect(shouldCreateFixtureUsers(env)).toBe(true);
  });

  it("creates the fixture users on a marker run whose NODE_ENV is not production", () => {
    const env: NodeJS.ProcessEnv = {
      NODE_ENV: "development",
      [TEST_DB_WRAPPER_MARKER]: "1",
      TEST_DATABASE_URL: TEST_URL,
      DATABASE_URL: TEST_URL,
    };
    expect(shouldCreateFixtureUsers(env)).toBe(true);
  });

  it("refuses a marker run whose DATABASE_URL is not the test branch, naming variables only", () => {
    const env: NodeJS.ProcessEnv = {
      NODE_ENV: "production",
      [TEST_DB_WRAPPER_MARKER]: "1",
      TEST_DATABASE_URL: TEST_URL,
      DATABASE_URL: DEV_URL,
    };
    const message = messageOf(() => shouldCreateFixtureUsers(env));
    expect(message.startsWith("Failed to create fixture users:")).toBe(true);
    expect(message).toContain("DATABASE_URL is not TEST_DATABASE_URL");
    expect(message).not.toContain(DEV_URL);
    expect(message).not.toContain(TEST_URL);
  });

  it("refuses a marker run when TEST_DATABASE_URL is unset", () => {
    const env: NodeJS.ProcessEnv = {
      NODE_ENV: "production",
      [TEST_DB_WRAPPER_MARKER]: "1",
      DATABASE_URL: TEST_URL,
    };
    const message = messageOf(() => shouldCreateFixtureUsers(env));
    expect(message).toContain("Failed to create fixture users:");
    expect(message).toContain("TEST_DATABASE_URL is not set");
  });
});

describe("shouldCreateFixtureUsers: (b) production without the wrapper", () => {
  it("skips the fixture users when there is no marker and NODE_ENV=production", () => {
    const env: NodeJS.ProcessEnv = {
      NODE_ENV: "production",
      DATABASE_URL: DEV_URL,
      TEST_DATABASE_URL: TEST_URL,
    };
    expect(shouldCreateFixtureUsers(env)).toBe(false);
  });

  it("skips when the marker is present but not the wrapper value and NODE_ENV=production", () => {
    const env: NodeJS.ProcessEnv = {
      NODE_ENV: "production",
      [TEST_DB_WRAPPER_MARKER]: "0",
      DATABASE_URL: DEV_URL,
    };
    expect(shouldCreateFixtureUsers(env)).toBe(false);
  });
});

describe("shouldCreateFixtureUsers: (c) explicit development or test environment without the wrapper", () => {
  it("creates the fixture users when NODE_ENV is development", () => {
    expect(shouldCreateFixtureUsers({ NODE_ENV: "development", DATABASE_URL: DEV_URL })).toBe(true);
  });

  it("creates the fixture users when NODE_ENV is test", () => {
    expect(shouldCreateFixtureUsers({ NODE_ENV: "test", DATABASE_URL: DEV_URL })).toBe(true);
  });
});

describe("shouldCreateFixtureUsers: (d) default-deny without the wrapper", () => {
  it("skips the fixture users when no marker is set and NODE_ENV is unset", () => {
    expect(shouldCreateFixtureUsers({ DATABASE_URL: DEV_URL })).toBe(false);
  });

  it("skips the fixture users when the marker is set to 0 and NODE_ENV is unset", () => {
    expect(shouldCreateFixtureUsers({ [TEST_DB_WRAPPER_MARKER]: "0", DATABASE_URL: DEV_URL })).toBe(
      false,
    );
  });
});

describe("seed wiring (fixture-user gate)", () => {
  it("routes the step 26 test-user gate through shouldCreateFixtureUsers, not NODE_ENV alone", () => {
    const seedSource = readFileSync(new URL("../seed.ts", import.meta.url), "utf8");
    expect(seedSource).toContain("shouldCreateFixtureUsers(process.env)");
    expect(seedSource).not.toContain('if (process.env.NODE_ENV !== "production") {');
  });

  it("gates the LIVE release-flag ON rows with the same rule as the fixture users", () => {
    const seedSource = readFileSync(new URL("../seed.ts", import.meta.url), "utf8");
    expect(seedSource).toMatch(
      /if \(fixturesAllowed\) \{\s*for \(const flagKey of LIVE_RELEASE_FLAG_KEYS\)/,
    );
    expect(seedSource).not.toMatch(/\n  for \(const flagKey of LIVE_RELEASE_FLAG_KEYS\)/);
  });
});
