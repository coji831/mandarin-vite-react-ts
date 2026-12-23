/**
 * @file apps/backend/scripts/verify/rollout-hold-decision.ts
 * @description Epic 48 / Story 48-6: the pure rollout hold decision for one cohort step (10%, 50%, 100%).
 *   No I/O and no database. It reads the two stop signals of the 47 `KpiReport`: `week2Retention` (stop
 *   when below the floor) and `pivotChurnCohort` (stop when above the ceiling, since a higher churn value
 *   is worse). The floor and ceiling are operating values the owner sets outside the epic; this module
 *   never hardcodes a number for them.
 *
 *   Fail-closed: a missing floor or ceiling, or a missing metric, is HOLD, never PROCEED. A metric is
 *   usable only when it is a finite number in [0, 1]. The `KpiReport` sets `value` to 0 on an
 *   insufficient metric (empty denominator), so callers pass `gateMetricValue(metric)`, which returns
 *   null for an insufficient metric, instead of the raw `value`.
 *
 *   Comparisons are inclusive: a retention equal to the floor and a churn equal to the ceiling PROCEED.
 */

/** Hold or proceed for one cohort step. */
export type RolloutDecision = "HOLD" | "PROCEED";

/** The inputs the decision reads. A `null` or `undefined` value is treated as missing. */
export interface RolloutStepInput {
  /** `KpiReport.week2Retention.value`, or null when the metric is insufficient. */
  week2Retention: number | null | undefined;
  /** `KpiReport.pivotChurnCohort.value`, or null when the metric is insufficient. */
  pivotChurnCohort: number | null | undefined;
  /** Owner-operating minimum for `week2Retention`. Not set in the epic. */
  retentionFloor: number | null | undefined;
  /** Owner-operating maximum for `pivotChurnCohort`. Not set in the epic. */
  churnCeiling: number | null | undefined;
}

export interface RolloutStepDecision {
  decision: RolloutDecision;
  /** One entry per failing check. Empty when the decision is PROCEED. */
  reasons: string[];
}

/** Reason when the owner has not set a floor or a ceiling (or the value is not a ratio in [0, 1]). */
export const REASON_STOP_FLOOR_NOT_SET = "stop floor not set (owner-operating)";

/** Reason prefix when a metric is missing or not a finite ratio in [0, 1]. */
export const REASON_METRIC_MISSING = "metric missing";

function isRatio(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

/**
 * Decide hold or proceed for one rollout step. Every failing check adds one reason, so the list names
 * each reason the step is held.
 */
export function decideRolloutStep(input: RolloutStepInput): RolloutStepDecision {
  const { week2Retention, pivotChurnCohort, retentionFloor, churnCeiling } = input;
  const reasons: string[] = [];

  if (!isRatio(retentionFloor) || !isRatio(churnCeiling)) {
    reasons.push(REASON_STOP_FLOOR_NOT_SET);
  }
  if (!isRatio(week2Retention)) {
    reasons.push(`${REASON_METRIC_MISSING}: week2Retention`);
  }
  if (!isRatio(pivotChurnCohort)) {
    reasons.push(`${REASON_METRIC_MISSING}: pivotChurnCohort`);
  }
  if (isRatio(week2Retention) && isRatio(retentionFloor) && week2Retention < retentionFloor) {
    reasons.push(`week2Retention ${week2Retention} is below retentionFloor ${retentionFloor}`);
  }
  if (isRatio(pivotChurnCohort) && isRatio(churnCeiling) && pivotChurnCohort > churnCeiling) {
    reasons.push(`pivotChurnCohort ${pivotChurnCohort} is above churnCeiling ${churnCeiling}`);
  }

  return { decision: reasons.length === 0 ? "PROCEED" : "HOLD", reasons };
}

/**
 * The value to feed the decision for one `KpiMetric`: `null` when the metric is insufficient (its
 * `value` is then 0 and not a measurement), otherwise the `value`.
 */
export function gateMetricValue(metric: { value: number; insufficient: boolean }): number | null {
  return metric.insufficient ? null : metric.value;
}
