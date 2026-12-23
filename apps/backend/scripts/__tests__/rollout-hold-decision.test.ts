/**
 * @file apps/backend/scripts/__tests__/rollout-hold-decision.test.ts
 * @description Epic 48 / Story 48-6: the rollout hold decision. Pure inputs only, no database. Covers
 *   PROCEED, the inclusive boundaries, each HOLD branch, the reasons for each failing check, the unset
 *   floor or ceiling that holds even when the metrics are good, and the insufficient-metric mapping.
 */
import { describe, it, expect } from "vitest";
import {
  REASON_METRIC_MISSING,
  REASON_STOP_FLOOR_NOT_SET,
  decideRolloutStep,
  gateMetricValue,
  type RolloutStepInput,
} from "../verify/rollout-hold-decision.js";

const GOOD: RolloutStepInput = {
  week2Retention: 0.5,
  pivotChurnCohort: 0.2,
  retentionFloor: 0.4,
  churnCeiling: 0.3,
};

describe("rollout hold decision (Epic 48 / Story 48-6)", () => {
  it("proceeds when retention is above the floor and churn is under the ceiling", () => {
    expect(decideRolloutStep(GOOD)).toEqual({ decision: "PROCEED", reasons: [] });
  });

  it("proceeds when retention equals the floor (inclusive) and churn equals the ceiling (inclusive)", () => {
    expect(decideRolloutStep({ ...GOOD, week2Retention: 0.4, pivotChurnCohort: 0.3 })).toEqual({
      decision: "PROCEED",
      reasons: [],
    });
  });

  it("proceeds with zero churn against a zero ceiling", () => {
    expect(decideRolloutStep({ ...GOOD, pivotChurnCohort: 0, churnCeiling: 0 })).toEqual({
      decision: "PROCEED",
      reasons: [],
    });
  });

  it("holds when retention is below the floor, and the reason names week2Retention", () => {
    const result = decideRolloutStep({ ...GOOD, week2Retention: 0.39 });

    expect(result.decision).toBe("HOLD");
    expect(result.reasons).toEqual(["week2Retention 0.39 is below retentionFloor 0.4"]);
  });

  it("holds when churn is above the ceiling, and the reason names pivotChurnCohort", () => {
    const result = decideRolloutStep({ ...GOOD, pivotChurnCohort: 0.31 });

    expect(result.decision).toBe("HOLD");
    expect(result.reasons).toEqual(["pivotChurnCohort 0.31 is above churnCeiling 0.3"]);
  });

  it("holds on churn above a zero ceiling", () => {
    const result = decideRolloutStep({ ...GOOD, pivotChurnCohort: 0.01, churnCeiling: 0 });

    expect(result.decision).toBe("HOLD");
    expect(result.reasons).toHaveLength(1);
  });

  it("names both checks when both stop signals fail", () => {
    const result = decideRolloutStep({ ...GOOD, week2Retention: 0.1, pivotChurnCohort: 0.9 });

    expect(result.decision).toBe("HOLD");
    expect(result.reasons).toHaveLength(2);
    expect(result.reasons[0]).toContain("week2Retention");
    expect(result.reasons[1]).toContain("pivotChurnCohort");
  });

  it.each([
    ["retentionFloor", { retentionFloor: undefined }],
    ["retentionFloor", { retentionFloor: null }],
    ["churnCeiling", { churnCeiling: undefined }],
    ["churnCeiling", { churnCeiling: null }],
  ])("holds when %s is not set, even when both metrics are good (%#)", (_name, override) => {
    const result = decideRolloutStep({ ...GOOD, ...override } as RolloutStepInput);

    expect(result.decision).toBe("HOLD");
    expect(result.reasons).toEqual([REASON_STOP_FLOOR_NOT_SET]);
  });

  it("holds when the floor and ceiling are both unset, with one reason", () => {
    const result = decideRolloutStep({
      ...GOOD,
      retentionFloor: undefined,
      churnCeiling: null,
    });

    expect(result).toEqual({ decision: "HOLD", reasons: [REASON_STOP_FLOOR_NOT_SET] });
  });

  it("treats a floor or ceiling outside [0, 1] as not set", () => {
    expect(decideRolloutStep({ ...GOOD, retentionFloor: 1.5 }).reasons).toEqual([
      REASON_STOP_FLOOR_NOT_SET,
    ]);
    expect(decideRolloutStep({ ...GOOD, churnCeiling: Number.NaN }).reasons).toEqual([
      REASON_STOP_FLOOR_NOT_SET,
    ]);
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["below 0", -0.1],
    ["above 1", 1.1],
  ])("holds with a metric-missing reason when week2Retention is %s", (_name, value) => {
    const result = decideRolloutStep({ ...GOOD, week2Retention: value });

    expect(result.decision).toBe("HOLD");
    expect(result.reasons).toEqual([`${REASON_METRIC_MISSING}: week2Retention`]);
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["NaN", Number.NaN],
    ["above 1", 1.5],
  ])("holds with a metric-missing reason when pivotChurnCohort is %s", (_name, value) => {
    const result = decideRolloutStep({ ...GOOD, pivotChurnCohort: value });

    expect(result.decision).toBe("HOLD");
    expect(result.reasons).toEqual([`${REASON_METRIC_MISSING}: pivotChurnCohort`]);
  });

  it("reports missing metrics without also comparing them", () => {
    const result = decideRolloutStep({
      week2Retention: null,
      pivotChurnCohort: null,
      retentionFloor: 0.4,
      churnCeiling: 0.3,
    });

    expect(result.reasons).toEqual([
      `${REASON_METRIC_MISSING}: week2Retention`,
      `${REASON_METRIC_MISSING}: pivotChurnCohort`,
    ]);
  });

  it("holds an insufficient churn metric instead of reading its 0 value as no churn", () => {
    const churn = { value: 0, insufficient: true };
    const result = decideRolloutStep({
      ...GOOD,
      pivotChurnCohort: gateMetricValue(churn),
    });

    expect(result.decision).toBe("HOLD");
    expect(result.reasons).toEqual([`${REASON_METRIC_MISSING}: pivotChurnCohort`]);
  });
});

describe("gateMetricValue", () => {
  it("returns null for an insufficient metric", () => {
    expect(gateMetricValue({ value: 0, insufficient: true })).toBeNull();
  });

  it("returns the value for a measured metric, including an exact 0", () => {
    expect(gateMetricValue({ value: 0.25, insufficient: false })).toBe(0.25);
    expect(gateMetricValue({ value: 0, insufficient: false })).toBe(0);
  });
});
