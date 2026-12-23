/**
 * @file apps/backend/prisma/__tests__/staging-seed-pii.test.ts
 * @description Story 48-3: unit tests for the staging seed PII assertion (pure, no DB).
 *
 * Covers:
 *   - happy path: the seed's own test users carry zero raw PII and the assertion does not throw.
 *   - raw PII detected: a real email or display name is reported by field and row, and the thrown
 *     error never echoes the raw value.
 *   - encrypted column accepted: `encryptedPiiProfile` is exempt from the raw check, and it does not
 *     excuse a raw value in `email` or `displayName`.
 *   - seed wiring: the seed calls the assertion before it writes any test user.
 */
import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  assertStagingSeedHasNoRawPii,
  findRawPiiViolations,
  STAGING_SEED_USERS,
  type StagingSeedUserRow,
} from "../staging-seed-pii.js";

const REAL_EMAIL = "jane.realperson@gmail.com";
const REAL_NAME = "Jane Realperson";

describe("findRawPiiViolations (Story 48-3)", () => {
  it("reports zero raw PII for the seed's own test users (happy path)", () => {
    expect(findRawPiiViolations(STAGING_SEED_USERS)).toEqual([]);
    expect(() => assertStagingSeedHasNoRawPii(STAGING_SEED_USERS)).not.toThrow();
  });

  it("accepts a null display name and reserved-domain emails in any letter case", () => {
    const rows: StagingSeedUserRow[] = [
      { email: "learner@EXAMPLE.ORG", displayName: null },
      { email: "fixture@qa.test", displayName: "Test User" },
    ];
    expect(findRawPiiViolations(rows)).toEqual([]);
  });

  it("detects a raw email on a real domain and names the row and field", () => {
    const violations = findRawPiiViolations([
      { email: "test@example.com", displayName: "Test User" },
      { email: REAL_EMAIL, displayName: "Test User" },
    ]);
    expect(violations).toEqual([
      {
        rowIndex: 1,
        field: "email",
        reason: "email is not a synthetic address on a reserved test domain",
      },
    ]);
  });

  it("detects a raw display name and reports it by field", () => {
    const violations = findRawPiiViolations([
      { email: "demo@example.com", displayName: REAL_NAME },
    ]);
    expect(violations).toEqual([
      {
        rowIndex: 0,
        field: "displayName",
        reason: "displayName is not a declared synthetic label",
      },
    ]);
  });

  it("detects an email with no domain part", () => {
    const violations = findRawPiiViolations([{ email: "no-at-sign", displayName: null }]);
    expect(violations.map((v) => v.field)).toEqual(["email"]);
  });
});

describe("assertStagingSeedHasNoRawPii (Story 48-3)", () => {
  it("throws on any raw PII value, naming the field and never the value", () => {
    let caught: unknown;
    try {
      assertStagingSeedHasNoRawPii([{ email: REAL_EMAIL, displayName: REAL_NAME }]);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(Error);
    const message = (caught as Error).message;
    expect(message.startsWith("Failed to assert staging seed PII:")).toBe(true);
    expect(message).toContain("row 0 field email");
    expect(message).toContain("row 0 field displayName");
    expect(message).not.toContain(REAL_EMAIL);
    expect(message).not.toContain(REAL_NAME);
  });
});

describe("encrypted column (Story 48-3)", () => {
  it("accepts an encrypted profile in encryptedPiiProfile when email and display name are synthetic", () => {
    const rows: StagingSeedUserRow[] = [
      {
        email: "test@example.com",
        displayName: "Test User",
        encryptedPiiProfile: "v1:c2FsdA==:Y2lwaGVydGV4dA==",
      },
    ];
    expect(findRawPiiViolations(rows)).toEqual([]);
    expect(() => assertStagingSeedHasNoRawPii(rows)).not.toThrow();
  });

  it("does not let an encrypted profile excuse a raw email outside the encrypted column", () => {
    const violations = findRawPiiViolations([
      {
        email: REAL_EMAIL,
        displayName: "Test User",
        encryptedPiiProfile: "v1:c2FsdA==:Y2lwaGVydGV4dA==",
      },
    ]);
    expect(violations.map((v) => v.field)).toEqual(["email"]);
  });
});

describe("staging seed wiring (Story 48-3)", () => {
  it("calls the PII assertion before the first test-user upsert", () => {
    const seedSource = readFileSync(new URL("../seed.ts", import.meta.url), "utf8");
    const assertAt = seedSource.indexOf("assertStagingSeedHasNoRawPii(STAGING_SEED_USERS);");
    const upsertAt = seedSource.indexOf("where: { email: TEST_SEED_USER.email }");
    expect(assertAt).toBeGreaterThan(-1);
    expect(upsertAt).toBeGreaterThan(-1);
    expect(assertAt).toBeLessThan(upsertAt);
  });
});
