/**
 * @file apps/backend/src/modules/telemetry/services/pivotMetrics.ts
 * @description Epic 47 / Story 47-4: pivot metrics (pure, no I/O, no clock).
 *
 * Three measures over plain records:
 *
 * - Clean-hanzi adoption: among Fast Casual learners, the share in pivot state. A learner is in
 *   pivot state when the track is `fast_casual`, the mastered `audio_spoken` count has reached
 *   `GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN`, and the learner has acknowledged the clean-hanzi
 *   preview. This mirrors the Epic 40 pivot predicate (`isPivotReached` and `acknowledged`); the
 *   telemetry module does not import the pivot module, so the rule is restated here over the same
 *   threshold constant.
 * - Reveal-tap rate: `pinyin_reveal_logged` events per `review_rating` event in the supplied
 *   activity. Both names are members of the `ActivityEvent` union.
 * - Pivot churn cohort: learners in pivot state form the cohort, keyed on pivot state and not on a
 *   calendar date. A cohort member churns when no ActivityEvent falls in the churn window, which is
 *   days `PIVOT_CHURN_WINDOW_START_DAY` to `PIVOT_CHURN_WINDOW_END_DAY` (inclusive start, exclusive
 *   end) counted from the learner's pivot acknowledgment. Those days cover months 3 and 4.
 *
 * Every empty denominator returns `value: 0` with `insufficient: true`, never an error (AC4).
 * The inputs come through the Epic 47 read adapters (story 47-3) or from fixture arrays. Guest
 * activity is never passed in, so it is never counted.
 */

import { TAXONOMY_ONLY_EVENT_NAME, type ActivityEventType } from "@mandarin/shared-types";
import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";
import { MILLIS_PER_DAY } from "./week2Retention.js";

/** Track value that enters the clean-hanzi pivot. */
export const PIVOT_TRACK = "fast_casual";

/** Event whose count is the numerator of the reveal-tap rate. */
export const REVEAL_TAP_EVENT_TYPE: ActivityEventType = TAXONOMY_ONLY_EVENT_NAME.pinyinRevealLogged;

/** Event whose count is the denominator of the reveal-tap rate (one per graded review). */
export const REVIEW_RATING_EVENT_TYPE: ActivityEventType = "review_rating";

/** First day after pivot acknowledgment in the churn window (start of month 3, inclusive). */
export const PIVOT_CHURN_WINDOW_START_DAY = 60;

/** Last day after pivot acknowledgment in the churn window (end of month 4, exclusive). */
export const PIVOT_CHURN_WINDOW_END_DAY = 120;

/** One learner's pivot inputs, as the pivot predicate reads them. */
export interface PivotLearnerRecord {
  userId: string;
  /** Stored track string; only `fast_casual` can pivot. */
  track: string | null;
  /** Mastered `audio_spoken` count (the output of `countMasteredSpoken`). */
  masteredSpoken: number;
  /** When the learner acknowledged the clean-hanzi preview, or `null` when not acknowledged. */
  pivotAcknowledgedAt: Date | null;
}

/** One ActivityEvent as far as the pivot metrics read it. */
export interface PivotActivityRecord {
  userId: string;
  type: ActivityEventType;
  occurredAt: Date;
}

/** A pivot metric: `value` is `numerator / denominator`, or 0 when the denominator is 0. */
export interface PivotMetricResult {
  value: number;
  /** True when the denominator is zero, so the value is not a measurement. */
  insufficient: boolean;
  numerator: number;
  denominator: number;
}

/** Whether a learner is in pivot state at the given threshold (default: the configured value). */
export function isPivotState(
  learner: PivotLearnerRecord,
  threshold: number = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
): boolean {
  return (
    learner.track === PIVOT_TRACK &&
    learner.masteredSpoken >= threshold &&
    learner.pivotAcknowledgedAt !== null
  );
}

function toMetric(numerator: number, denominator: number): PivotMetricResult {
  if (denominator === 0) {
    return { value: 0, insufficient: true, numerator, denominator };
  }
  return { value: numerator / denominator, insufficient: false, numerator, denominator };
}

/** Learners keyed by `userId`; the first record for an id wins. */
function uniqueLearners(learners: readonly PivotLearnerRecord[]): PivotLearnerRecord[] {
  const byUser = new Map<string, PivotLearnerRecord>();
  for (const learner of learners) {
    if (!byUser.has(learner.userId)) byUser.set(learner.userId, learner);
  }
  return [...byUser.values()];
}

/**
 * Clean-hanzi adoption: pivot-state learners over Fast Casual learners. The denominator is every
 * `fast_casual` learner, whether or not they have reached the threshold, so the rate shows how many
 * of the pivot track's learners have adopted clean hanzi.
 */
export function computeCleanHanziAdoption(
  learners: readonly PivotLearnerRecord[],
  threshold: number = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
): PivotMetricResult {
  const fastCasual = uniqueLearners(learners).filter((learner) => learner.track === PIVOT_TRACK);
  const adopted = fastCasual.filter((learner) => isPivotState(learner, threshold)).length;
  return toMetric(adopted, fastCasual.length);
}

/**
 * Reveal-tap rate: `pinyin_reveal_logged` events over `review_rating` events. Events of any other
 * type are ignored.
 */
export function computeRevealTapRate(activity: readonly PivotActivityRecord[]): PivotMetricResult {
  let reveals = 0;
  let ratings = 0;
  for (const event of activity) {
    if (event.type === REVEAL_TAP_EVENT_TYPE) reveals += 1;
    else if (event.type === REVIEW_RATING_EVENT_TYPE) ratings += 1;
  }
  return toMetric(reveals, ratings);
}

/**
 * Month 3-4 churn cohort keyed on pivot state. The cohort is the learners in pivot state. A cohort
 * member churns when none of their ActivityEvents falls in
 * `[pivotAcknowledgedAt + PIVOT_CHURN_WINDOW_START_DAY, pivotAcknowledgedAt + PIVOT_CHURN_WINDOW_END_DAY)`.
 * The numerator counts churned members and the denominator counts the cohort. An empty cohort gives 0.
 */
export function computePivotChurnCohort(
  learners: readonly PivotLearnerRecord[],
  activity: readonly PivotActivityRecord[],
  threshold: number = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
): PivotMetricResult {
  const cohort = uniqueLearners(learners).filter(
    (learner) => isPivotState(learner, threshold) && learner.pivotAcknowledgedAt !== null,
  );
  const cohortById = new Map<string, number>();
  for (const learner of cohort) {
    cohortById.set(learner.userId, learner.pivotAcknowledgedAt!.getTime());
  }

  const activeInWindow = new Set<string>();
  for (const event of activity) {
    const pivotedAt = cohortById.get(event.userId);
    if (pivotedAt === undefined) continue;
    const elapsed = event.occurredAt.getTime() - pivotedAt;
    const dayIndex = Math.floor(elapsed / MILLIS_PER_DAY);
    if (dayIndex >= PIVOT_CHURN_WINDOW_START_DAY && dayIndex < PIVOT_CHURN_WINDOW_END_DAY) {
      activeInWindow.add(event.userId);
    }
  }

  const churned = [...cohortById.keys()].filter((userId) => !activeInWindow.has(userId)).length;
  return toMetric(churned, cohort.length);
}
