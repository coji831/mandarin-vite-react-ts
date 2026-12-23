/**
 * @file apps/backend/src/modules/audit/services/__tests__/build-audit-record.test.ts
 * @description Epic 48 / Story 48-2: unit tests for `buildAuditRecord`. Every validation branch is
 *   exercised: who, when, what and details. Time is injected, so the record is deterministic.
 */
import { describe, it, expect } from "vitest";
import { buildAuditRecord } from "../build-audit-record.js";
import { AUDIT_ACTIONS, isAuditAction, type AuditRecordInput } from "../../types/audit-record.js";

const OCCURRED_AT = new Date("2026-12-23T10:00:00.000Z");

function input(overrides: Partial<AuditRecordInput> = {}): AuditRecordInput {
  return {
    actorUserId: "admin-1",
    action: "FLAG_TOGGLE",
    targetType: "feature_flag",
    targetId: "month4_pivot_enabled",
    occurredAt: OCCURRED_AT,
    details: { before: false, after: true },
    ...overrides,
  };
}

describe("buildAuditRecord (Epic 48 / Story 48-2)", () => {
  it("records who, when and what for a valid admin write", () => {
    const record = buildAuditRecord(input());
    expect(record).toEqual({
      actorUserId: "admin-1",
      action: "FLAG_TOGGLE",
      targetType: "feature_flag",
      targetId: "month4_pivot_enabled",
      occurredAt: OCCURRED_AT,
      details: { before: false, after: true },
    });
  });

  it("accepts each admin write action in the closed vocabulary", () => {
    expect(AUDIT_ACTIONS).toEqual(["CURRICULUM_EDIT", "CARRYOVER_WEIGHT_CHANGE", "FLAG_TOGGLE"]);
    for (const action of AUDIT_ACTIONS) {
      expect(buildAuditRecord(input({ action })).action).toBe(action);
    }
  });

  it("refuses an action outside the closed vocabulary", () => {
    expect(() => buildAuditRecord(input({ action: "USER_DELETE" as never }))).toThrow(
      "Failed to build audit record: action is not a known admin write",
    );
    expect(isAuditAction("flag_toggle")).toBe(false);
  });

  it.each([
    ["an empty actor", { actorUserId: "" }, "actor user id is required"],
    ["a whitespace-only actor", { actorUserId: "   " }, "actor user id is required"],
    ["a missing actor", { actorUserId: undefined as never }, "actor user id is required"],
    ["an empty target type", { targetType: " " }, "target type is required"],
    ["an empty target id", { targetId: "" }, "target id is required"],
  ])("refuses %s", (_label, override, message) => {
    expect(() => buildAuditRecord(input(override))).toThrow(
      `Failed to build audit record: ${message}`,
    );
  });

  it("accepts a null target id for a write that names no single entity", () => {
    expect(buildAuditRecord(input({ targetId: null })).targetId).toBeNull();
  });

  it("refuses an invalid occurredAt", () => {
    expect(() => buildAuditRecord(input({ occurredAt: new Date("not-a-date") }))).toThrow(
      "Failed to build audit record: occurredAt must be a valid date",
    );
    expect(() => buildAuditRecord(input({ occurredAt: "2026-12-23" as never }))).toThrow(
      "Failed to build audit record: occurredAt must be a valid date",
    );
  });

  it("copies occurredAt so a later mutation of the caller's Date does not change the record", () => {
    const at = new Date("2026-12-23T10:00:00.000Z");
    const record = buildAuditRecord(input({ occurredAt: at }));
    at.setUTCFullYear(2000);
    expect(record.occurredAt.toISOString()).toBe("2026-12-23T10:00:00.000Z");
  });

  it("records null details when none are given", () => {
    expect(buildAuditRecord(input({ details: undefined })).details).toBeNull();
    expect(buildAuditRecord(input({ details: null })).details).toBeNull();
  });

  it("refuses nested or array details", () => {
    expect(() => buildAuditRecord(input({ details: { nested: { a: 1 } } as never }))).toThrow(
      "Failed to build audit record: details values must be strings, finite numbers, booleans or null",
    );
    expect(() => buildAuditRecord(input({ details: ["x"] as never }))).toThrow(
      "Failed to build audit record: details must be a flat object",
    );
  });

  it("refuses a non-finite number in details", () => {
    expect(() => buildAuditRecord(input({ details: { weight: Number.NaN } }))).toThrow(
      "Failed to build audit record: details values must be strings, finite numbers, booleans or null",
    );
  });

  it("refuses an empty details key", () => {
    expect(() => buildAuditRecord(input({ details: { " ": "x" } }))).toThrow(
      "Failed to build audit record: details keys must be non-empty",
    );
  });

  it("copies details so the record does not share the caller's object", () => {
    const details = { before: 0.5, after: 0.7 };
    const record = buildAuditRecord(input({ details }));
    details.after = 0.9;
    expect(record.details).toEqual({ before: 0.5, after: 0.7 });
  });
});
