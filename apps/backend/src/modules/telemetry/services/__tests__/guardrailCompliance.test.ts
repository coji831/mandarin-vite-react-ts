/**
 * @file apps/backend/src/modules/telemetry/services/__tests__/guardrailCompliance.test.ts
 * @description Unit tests for the Epic 47 / Story 47-6 guardrail compliance metrics. Every
 * timestamp is a fixed literal (pinned time); the functions read no clock. Open question recorded
 * in the module: the zero-output emitter (Epic 37) may be cron or request path; fixtures here do
 * not depend on which.
 */
import { describe, it, expect } from "vitest";
import {
  SPEAKING_TARGET_FLOOR_MINUTES,
  SPEAKING_TARGET_MAX_MINUTES,
} from "@mandarin/shared-constants";
import {
  GUARDRAIL_DEFAULT_TARGET_MINUTES,
  MILLIS_PER_WEEK,
  ZERO_OUTPUT_LOOKBACK_WEEKS,
  ZERO_OUTPUT_WEEKS_TO_FLAG,
  computeWeeklySpeakingMinutes,
  computeZeroOutputFlag,
  resolveSpeakingTargetMinutes,
  weekIndexOf,
  type GuardrailEventRecord,
} from "../guardrailCompliance.js";

const USER = "learner-1";
// 2026-12-21 is a Monday (ISO week 2026-W52 starts 2026-12-21).
const WEEK_START = new Date("2026-12-21T00:00:00.000Z");
const MID_WEEK = new Date("2026-12-23T12:00:00.000Z");
const PREVIOUS_WEEK = new Date("2026-12-14T12:00:00.000Z");
const TWO_WEEKS_AGO = new Date("2026-12-07T12:00:00.000Z");
const THREE_WEEKS_AGO = new Date("2026-11-30T12:00:00.000Z");

function session(occurredAt: Date, minutes: number, userId = USER): GuardrailEventRecord {
  return { userId, type: "speaking_session_logged", occurredAt, minutes };
}

function flag(occurredAt: Date, userId = USER): GuardrailEventRecord {
  return { userId, type: "speaking_zero_output_flagged", occurredAt };
}

describe("resolveSpeakingTargetMinutes", () => {
  it("returns the 60-minute floor when weeklyStudyHours is unset", () => {
    expect(resolveSpeakingTargetMinutes(null)).toBe(GUARDRAIL_DEFAULT_TARGET_MINUTES);
    expect(resolveSpeakingTargetMinutes(undefined)).toBe(SPEAKING_TARGET_FLOOR_MINUTES);
  });

  it("converts weeklyStudyHours to minutes and clamps to the floor and cap", () => {
    expect(resolveSpeakingTargetMinutes(1)).toBe(SPEAKING_TARGET_FLOOR_MINUTES);
    expect(resolveSpeakingTargetMinutes(3)).toBe(180);
    expect(resolveSpeakingTargetMinutes(7)).toBe(420);
    expect(resolveSpeakingTargetMinutes(30)).toBe(SPEAKING_TARGET_MAX_MINUTES);
  });

  it("treats weeklyStudyHours as hours: 2 hours are 120 minutes, above the 60-minute floor", () => {
    expect(SPEAKING_TARGET_FLOOR_MINUTES).toBe(60);
    expect(resolveSpeakingTargetMinutes(2)).toBe(2 * 60);
    expect(resolveSpeakingTargetMinutes(2)).toBe(120);
  });

  it("rejects a non-positive or fractional weeklyStudyHours", () => {
    expect(() => resolveSpeakingTargetMinutes(0)).toThrow(RangeError);
    expect(() => resolveSpeakingTargetMinutes(-1)).toThrow(RangeError);
    expect(() => resolveSpeakingTargetMinutes(2.5)).toThrow(RangeError);
  });
});

describe("computeWeeklySpeakingMinutes", () => {
  const target = GUARDRAIL_DEFAULT_TARGET_MINUTES;

  it("sums speaking minutes in the ISO week and compares them to the target", () => {
    const events = [session(WEEK_START, 30), session(MID_WEEK, 15), session(PREVIOUS_WEEK, 200)];
    const result = computeWeeklySpeakingMinutes(events, {
      userId: USER,
      weekOf: MID_WEEK,
      targetMinutes: target,
    });
    expect(result.value).toBe(45);
    expect(result.targetMinutes).toBe(target);
    expect(result.attainment).toBeCloseTo(45 / target);
    expect(result.belowTarget).toBe(true);
    expect(result.insufficient).toBe(false);
  });

  it("is not below target once the week reaches the target", () => {
    const events = [session(MID_WEEK, target)];
    const result = computeWeeklySpeakingMinutes(events, {
      userId: USER,
      weekOf: MID_WEEK,
      targetMinutes: target,
    });
    expect(result.belowTarget).toBe(false);
  });

  it("returns 0 with insufficient true on empty input, not an error", () => {
    const result = computeWeeklySpeakingMinutes([], {
      userId: USER,
      weekOf: MID_WEEK,
      targetMinutes: target,
    });
    expect(result.value).toBe(0);
    expect(result.insufficient).toBe(true);
    expect(result.belowTarget).toBe(true);
  });

  it("ignores other learners and the zero-output flag event", () => {
    const events = [session(MID_WEEK, 30, "other"), flag(MID_WEEK)];
    const result = computeWeeklySpeakingMinutes(events, {
      userId: USER,
      weekOf: MID_WEEK,
      targetMinutes: target,
    });
    expect(result.value).toBe(0);
    expect(result.insufficient).toBe(true);
  });

  it("counts a session on the Sunday 23:59 UTC edge in the ending week and Monday 00:00 in the next", () => {
    const sundayLate = new Date("2026-12-27T23:59:59.000Z");
    const mondayStart = new Date("2026-12-28T00:00:00.000Z");
    const events = [session(sundayLate, 10), session(mondayStart, 20)];
    const sunday = computeWeeklySpeakingMinutes(events, {
      userId: USER,
      weekOf: sundayLate,
      targetMinutes: target,
    });
    const monday = computeWeeklySpeakingMinutes(events, {
      userId: USER,
      weekOf: mondayStart,
      targetMinutes: target,
    });
    expect(sunday.value).toBe(10);
    expect(monday.value).toBe(20);
  });
});

describe("computeZeroOutputFlag", () => {
  it("flags two consecutive zero-output completed weeks", () => {
    // Speaking three weeks ago; the two completed weeks since are zero-output.
    const events = [session(THREE_WEEKS_AGO, 30)];
    const result = computeZeroOutputFlag(events, { userId: USER, asOf: MID_WEEK });
    expect(result.consecutiveZeroWeeks).toBe(2);
    expect(result.flagged).toBe(true);
    expect(result.insufficient).toBe(false);
  });

  it("does not flag a single zero-output week", () => {
    const events = [session(THREE_WEEKS_AGO, 30), session(TWO_WEEKS_AGO, 30)];
    const result = computeZeroOutputFlag(events, { userId: USER, asOf: MID_WEEK });
    expect(result.consecutiveZeroWeeks).toBe(1);
    expect(result.flagged).toBe(false);
  });

  it("resets the run when a week has speaking output", () => {
    const events = [session(PREVIOUS_WEEK, 15), session(THREE_WEEKS_AGO, 15)];
    const result = computeZeroOutputFlag(events, { userId: USER, asOf: MID_WEEK });
    expect(result.consecutiveZeroWeeks).toBe(0);
    expect(result.flagged).toBe(false);
  });

  it("ignores events after asOf", () => {
    // The only session is in the current week, which is after asOf (2026-12-15, week W51),
    // so it must not count as history.
    const events = [session(MID_WEEK, 30)];
    const asOf = new Date("2026-12-15T00:00:00.000Z");
    const result = computeZeroOutputFlag(events, { userId: USER, asOf });
    expect(result.insufficient).toBe(true);
    expect(result.flagged).toBe(false);
  });

  it("returns insufficient and not flagged on empty input", () => {
    const result = computeZeroOutputFlag([], { userId: USER, asOf: MID_WEEK });
    expect(result.consecutiveZeroWeeks).toBe(0);
    expect(result.flagged).toBe(false);
    expect(result.emittedFlags).toBe(0);
    expect(result.insufficient).toBe(true);
  });

  it("counts emitted speaking_zero_output_flagged rows separately", () => {
    const events = [session(TWO_WEEKS_AGO, 30), flag(PREVIOUS_WEEK), flag(MID_WEEK, "other")];
    const result = computeZeroOutputFlag(events, { userId: USER, asOf: MID_WEEK });
    expect(result.emittedFlags).toBe(1);
  });

  it("stops the walk at the lookback bound for a learner with no output for a year", () => {
    const longAgo = new Date(
      WEEK_START.getTime() - (ZERO_OUTPUT_LOOKBACK_WEEKS + 10) * MILLIS_PER_WEEK,
    );
    const result = computeZeroOutputFlag([session(longAgo, 30)], { userId: USER, asOf: MID_WEEK });
    expect(result.consecutiveZeroWeeks).toBe(ZERO_OUTPUT_LOOKBACK_WEEKS);
    expect(result.flagged).toBe(ZERO_OUTPUT_LOOKBACK_WEEKS >= ZERO_OUTPUT_WEEKS_TO_FLAG);
  });

  it("uses integer week indices so consecutive weeks differ by one", () => {
    expect(weekIndexOf(MID_WEEK) - weekIndexOf(PREVIOUS_WEEK)).toBe(1);
    expect(weekIndexOf(PREVIOUS_WEEK) - weekIndexOf(TWO_WEEKS_AGO)).toBe(1);
  });
});
