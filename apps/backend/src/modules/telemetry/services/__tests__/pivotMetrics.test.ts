/**
 * @file apps/backend/src/modules/telemetry/services/__tests__/pivotMetrics.test.ts
 * @description Unit tests for the Epic 47 / Story 47-4 pivot metrics. All timestamps are fixed
 * literals (pinned time); the functions read no clock. The threshold comes from GATE_THRESHOLDS,
 * never from a literal in these tests.
 */
import { describe, it, expect } from "vitest";
import { GATE_THRESHOLDS, PIVOT_MASTERED_SPOKEN_BAND } from "../../../../config/gate-thresholds.js";
import { MILLIS_PER_DAY } from "../week2Retention.js";
import {
  PIVOT_CHURN_WINDOW_END_DAY,
  PIVOT_CHURN_WINDOW_START_DAY,
  computeCleanHanziAdoption,
  computePivotChurnCohort,
  computeRevealTapRate,
  isPivotState,
  type PivotActivityRecord,
  type PivotLearnerRecord,
} from "../pivotMetrics.js";

const ACKNOWLEDGED_AT = new Date("2026-01-01T00:00:00.000Z");
const THRESHOLD = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;

/** Returns the instant `days` days (plus `extraMs`) after the acknowledgment. */
function afterDays(days: number, extraMs = 0): Date {
  return new Date(ACKNOWLEDGED_AT.getTime() + days * MILLIS_PER_DAY + extraMs);
}

function pivotedLearner(userId: string): PivotLearnerRecord {
  return {
    userId,
    track: "fast_casual",
    masteredSpoken: THRESHOLD,
    pivotAcknowledgedAt: ACKNOWLEDGED_AT,
  };
}

describe("PIVOT_MASTERED_SPOKEN_MIN (Epic 47 / Story 47-4)", () => {
  it("is read from GATE_THRESHOLDS and lies inside the [200, 300] band", () => {
    expect(PIVOT_MASTERED_SPOKEN_BAND).toEqual({ min: 200, max: 300 });
    expect(THRESHOLD).toBeGreaterThanOrEqual(PIVOT_MASTERED_SPOKEN_BAND.min);
    expect(THRESHOLD).toBeLessThanOrEqual(PIVOT_MASTERED_SPOKEN_BAND.max);
  });
});

describe("isPivotState", () => {
  it("requires fast_casual, the threshold and an acknowledgment", () => {
    expect(isPivotState(pivotedLearner("u1"))).toBe(true);
    expect(isPivotState({ ...pivotedLearner("u1"), track: "standard_hsk" })).toBe(false);
    expect(isPivotState({ ...pivotedLearner("u1"), masteredSpoken: THRESHOLD - 1 })).toBe(false);
    expect(isPivotState({ ...pivotedLearner("u1"), pivotAcknowledgedAt: null })).toBe(false);
  });
});

describe("computeCleanHanziAdoption", () => {
  it("returns the share of fast_casual learners in pivot state", () => {
    const learners: PivotLearnerRecord[] = [
      pivotedLearner("a"),
      { ...pivotedLearner("b"), masteredSpoken: 0, pivotAcknowledgedAt: null },
      { ...pivotedLearner("c"), track: "standard_hsk" },
      { ...pivotedLearner("d"), masteredSpoken: 0, pivotAcknowledgedAt: null },
    ];
    const result = computeCleanHanziAdoption(learners);
    expect(result).toEqual({
      value: 1 / 3,
      insufficient: false,
      numerator: 1,
      denominator: 3,
    });
  });

  it("returns 0 with insufficient set when there are no fast_casual learners", () => {
    const result = computeCleanHanziAdoption([]);
    expect(result).toEqual({ value: 0, insufficient: true, numerator: 0, denominator: 0 });
  });

  it("counts each user once, keeping the first record", () => {
    const result = computeCleanHanziAdoption([pivotedLearner("a"), pivotedLearner("a")]);
    expect(result.denominator).toBe(1);
    expect(result.numerator).toBe(1);
  });
});

describe("computeRevealTapRate", () => {
  const event = (type: PivotActivityRecord["type"], userId = "u1"): PivotActivityRecord => ({
    userId,
    type,
    occurredAt: ACKNOWLEDGED_AT,
  });

  it("divides pinyin_reveal_logged events by review_rating events", () => {
    const result = computeRevealTapRate([
      event("pinyin_reveal_logged"),
      event("pinyin_reveal_logged"),
      event("review_rating"),
      event("review_rating"),
      event("review_rating"),
      event("review_rating"),
      event("speaking_session_logged"),
    ]);
    expect(result).toEqual({ value: 0.5, insufficient: false, numerator: 2, denominator: 4 });
  });

  it("returns 0 with insufficient set when there are no reviews", () => {
    const result = computeRevealTapRate([event("pinyin_reveal_logged")]);
    expect(result).toEqual({ value: 0, insufficient: true, numerator: 1, denominator: 0 });
  });

  it("returns 0 with insufficient set for an empty activity list", () => {
    expect(computeRevealTapRate([])).toEqual({
      value: 0,
      insufficient: true,
      numerator: 0,
      denominator: 0,
    });
  });
});

describe("computePivotChurnCohort", () => {
  const windowStart = afterDays(PIVOT_CHURN_WINDOW_START_DAY);
  const windowEnd = afterDays(PIVOT_CHURN_WINDOW_END_DAY);

  it("returns the churned share of pivot-state learners", () => {
    const learners = [pivotedLearner("stays"), pivotedLearner("leaves"), pivotedLearner("late")];
    const activity: PivotActivityRecord[] = [
      { userId: "stays", type: "review_rating", occurredAt: windowStart },
      { userId: "late", type: "review_rating", occurredAt: windowEnd },
      { userId: "leaves", type: "review_rating", occurredAt: afterDays(30) },
    ];
    const result = computePivotChurnCohort(learners, activity);
    expect(result).toEqual({ value: 2 / 3, insufficient: false, numerator: 2, denominator: 3 });
  });

  it("excludes learners who are not in pivot state from the cohort", () => {
    const learners = [pivotedLearner("in"), { ...pivotedLearner("out"), track: "standard_hsk" }];
    const result = computePivotChurnCohort(learners, []);
    expect(result.denominator).toBe(1);
    expect(result.numerator).toBe(1);
  });

  it("returns 0, not an error, when the cohort is empty", () => {
    const result = computePivotChurnCohort([], []);
    expect(result).toEqual({ value: 0, insufficient: true, numerator: 0, denominator: 0 });
  });

  it("returns 0 with a measured denominator when every cohort member stays active", () => {
    const result = computePivotChurnCohort(
      [pivotedLearner("a")],
      [{ userId: "a", type: "review_rating", occurredAt: windowStart }],
    );
    expect(result).toEqual({ value: 0, insufficient: false, numerator: 0, denominator: 1 });
  });
});
