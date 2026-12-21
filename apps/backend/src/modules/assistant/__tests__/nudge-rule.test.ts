/**
 * @file apps/backend/src/modules/assistant/__tests__/nudge-rule.test.ts
 * @description Pure practice-nudge rule (Epic 44 / Story 44-05): the rule truth table (opt-in, quiet hours, timezone,
 *   review count), the quiet-window boundaries at the hour edges, the learner-local hour reader with fixed instants,
 *   the deterministic A/B assignment (pinned values, stable across calls) and the control variant's null message.
 */
import { describe, it, expect } from "vitest";
import {
  NUDGE_CONTROL_VARIANT,
  NUDGE_EXPERIMENT_ID,
  NUDGE_QUIET_HOURS,
  NUDGE_RULE_ID,
  NUDGE_TREATMENT_VARIANT,
  assignNudgeVariant,
  buildNudge,
  createReviewDueNudgeRule,
  isInQuietHours,
  localHourIn,
  nudgeMessageFor,
  type NudgeRuleContext,
} from "../types/nudge.js";

const rule = createReviewDueNudgeRule();

function ctx(overrides: Partial<NudgeRuleContext> = {}): NudgeRuleContext {
  return { reviewDueCount: 3, optedIn: true, localHour: 12, ...overrides };
}

describe("nudge.review_due.v1 rule (Story 44-05)", () => {
  it("declares the rule id, the default experiment and opt-in default OFF", () => {
    expect(rule.id).toBe(NUDGE_RULE_ID);
    expect(rule.id).toBe("nudge.review_due.v1");
    expect(rule.experimentId).toBe(NUDGE_EXPERIMENT_ID);
    expect(rule.optInDefault).toBe(false);
    expect(rule.quietHours).toEqual({ startHour: 21, endHour: 8 });
  });

  it("never matches a learner who has not opted in, whatever the other facts", () => {
    expect(rule.matches(ctx({ optedIn: false }))).toBe(false);
    expect(rule.matches(ctx({ optedIn: false, reviewDueCount: 50, localHour: 12 }))).toBe(false);
  });

  it("matches only when opted in, the local hour is known, outside quiet hours and reviews are due", () => {
    expect(rule.matches(ctx())).toBe(true);
  });

  it("returns no nudge when the review-due count is zero", () => {
    expect(rule.matches(ctx({ reviewDueCount: 0 }))).toBe(false);
  });

  it("suppresses the nudge when the learner timezone is missing (local hour unknown)", () => {
    expect(rule.matches(ctx({ localHour: null }))).toBe(false);
  });

  it("suppresses the nudge at each quiet-hour edge (20 open, 21 quiet, 7 quiet, 8 open)", () => {
    expect(rule.matches(ctx({ localHour: 20 }))).toBe(true);
    expect(rule.matches(ctx({ localHour: 21 }))).toBe(false);
    expect(rule.matches(ctx({ localHour: 7 }))).toBe(false);
    expect(rule.matches(ctx({ localHour: 8 }))).toBe(true);
  });

  it("suppresses every hour of the 21:00 to 08:00 window and allows every hour outside it", () => {
    for (let hour = 0; hour < 24; hour += 1) {
      const quiet = hour >= 21 || hour < 8;
      expect(rule.matches(ctx({ localHour: hour }))).toBe(!quiet);
    }
  });
});

describe("isInQuietHours", () => {
  it("treats the overnight window 21 to 8 as half-open", () => {
    expect(isInQuietHours(20, NUDGE_QUIET_HOURS)).toBe(false);
    expect(isInQuietHours(21, NUDGE_QUIET_HOURS)).toBe(true);
    expect(isInQuietHours(23, NUDGE_QUIET_HOURS)).toBe(true);
    expect(isInQuietHours(0, NUDGE_QUIET_HOURS)).toBe(true);
    expect(isInQuietHours(7, NUDGE_QUIET_HOURS)).toBe(true);
    expect(isInQuietHours(8, NUDGE_QUIET_HOURS)).toBe(false);
  });

  it("handles a same-day window without wrapping", () => {
    const daytime = { startHour: 9, endHour: 17 };
    expect(isInQuietHours(8, daytime)).toBe(false);
    expect(isInQuietHours(9, daytime)).toBe(true);
    expect(isInQuietHours(16, daytime)).toBe(true);
    expect(isInQuietHours(17, daytime)).toBe(false);
  });

  it("rejects an hour outside 0 to 23 (fail fast)", () => {
    expect(() => isInQuietHours(24, NUDGE_QUIET_HOURS)).toThrow(
      "Failed to evaluate nudge quiet hours",
    );
    expect(() => isInQuietHours(-1, NUDGE_QUIET_HOURS)).toThrow(
      "Failed to evaluate nudge quiet hours",
    );
  });
});

describe("localHourIn (learner-local hour from a stored timezone)", () => {
  // Asia/Ho_Chi_Minh is UTC+7 with no daylight saving, so these instants pin the local hour exactly.
  const HCM = "Asia/Ho_Chi_Minh";

  it("reads the learner-local hour for fixed instants at the quiet-hour edges", () => {
    expect(localHourIn(new Date("2026-12-21T13:59:00.000Z"), HCM)).toBe(20);
    expect(localHourIn(new Date("2026-12-21T14:00:00.000Z"), HCM)).toBe(21);
    expect(localHourIn(new Date("2026-12-21T00:59:00.000Z"), HCM)).toBe(7);
    expect(localHourIn(new Date("2026-12-21T01:00:00.000Z"), HCM)).toBe(8);
  });

  it("returns null when no timezone is stored", () => {
    expect(localHourIn(new Date("2026-12-21T05:00:00.000Z"), null)).toBeNull();
    expect(localHourIn(new Date("2026-12-21T05:00:00.000Z"), "   ")).toBeNull();
  });

  it("returns null for an invalid IANA zone instead of throwing (fails closed)", () => {
    expect(localHourIn(new Date("2026-12-21T05:00:00.000Z"), "Not/AZone")).toBeNull();
  });
});

describe("A/B assignment (Epic 32 experimentId, Epic 34 variant)", () => {
  it("pins the variant for known inputs", () => {
    expect(assignNudgeVariant("user-1", NUDGE_EXPERIMENT_ID)).toBe(NUDGE_CONTROL_VARIANT);
    expect(assignNudgeVariant("user-2", NUDGE_EXPERIMENT_ID)).toBe(NUDGE_TREATMENT_VARIANT);
    expect(assignNudgeVariant("user-3", NUDGE_EXPERIMENT_ID)).toBe(NUDGE_CONTROL_VARIANT);
    expect(assignNudgeVariant("user-4", NUDGE_EXPERIMENT_ID)).toBe(NUDGE_TREATMENT_VARIANT);
  });

  it("is stable across calls for the same user and experiment", () => {
    const first = assignNudgeVariant("user-2", NUDGE_EXPERIMENT_ID);
    for (let call = 0; call < 20; call += 1) {
      expect(assignNudgeVariant("user-2", NUDGE_EXPERIMENT_ID)).toBe(first);
    }
  });

  it("can give the same user a different variant under a different experiment", () => {
    expect(assignNudgeVariant("user-1", "nudge_review_due_v2")).toBe(NUDGE_TREATMENT_VARIANT);
  });

  it("builds the control payload with a null message (measured, not shown)", () => {
    const nudge = buildNudge(rule, "user-1", 4);
    expect(nudge).toEqual({
      ruleId: "nudge.review_due.v1",
      experimentId: NUDGE_EXPERIMENT_ID,
      variant: "control",
      message: null,
    });
  });

  it("builds the treatment payload with the nudge message", () => {
    const nudge = buildNudge(rule, "user-2", 4);
    expect(nudge.variant).toBe("nudge");
    expect(nudge.message).toBe(nudgeMessageFor(4));
    expect(nudge.message).toBe("You have 4 reviews due. A few minutes now keeps them fresh.");
  });

  it("uses the singular noun for one review", () => {
    expect(nudgeMessageFor(1)).toBe("You have 1 review due. A few minutes now keeps them fresh.");
  });
});

describe("createReviewDueNudgeRule", () => {
  it("rejects an empty experiment id (fail fast)", () => {
    expect(() => createReviewDueNudgeRule("  ")).toThrow("Failed to create nudge rule");
  });

  it("carries a configured experiment id into the rule and the payload", () => {
    const configured = createReviewDueNudgeRule("exp_alt");
    expect(configured.experimentId).toBe("exp_alt");
    expect(buildNudge(configured, "user-1", 2).experimentId).toBe("exp_alt");
  });
});
