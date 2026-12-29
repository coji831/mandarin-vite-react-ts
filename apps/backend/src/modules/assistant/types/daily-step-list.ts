/**
 * @file apps/backend/src/modules/assistant/types/daily-step-list.ts
 * @description The daily step list rule (Epic 51 / Story 51-2). A pure function: it takes the rule-scheduled daily
 *   plan tasks and returns the steps of the run with their fixed time estimates. No clock, no I/O.
 *
 *   The estimate is one fixed number of minutes per step kind (Epic 51 question 3). The total is the plain sum of the
 *   listed steps, not rounded to 5.
 */

import type {
  ContentDailyPlanTask,
  DailyStep,
  DailyStepKind,
  DailyStepList,
} from "@mandarin/shared-types";

/**
 * The fixed time estimate, in minutes, of one step of each kind. A single named place: change a value here and both
 * the step list and its total follow.
 */
export const DAILY_STEP_ESTIMATE_MINUTES: Readonly<Record<DailyStepKind, number>> = {
  review_due: 8,
  new_words: 4,
};

/** The empty step list: no step is due, and it is also the guest default. */
export const EMPTY_DAILY_STEP_LIST: DailyStepList = {
  steps: [],
  totalEstimateMinutes: 0,
  newWordsLeft: 0,
  dueTomorrow: 0,
  daysSinceLastActivity: null,
};

/** The most due words one run takes, so the card never promises more than a sitting. */
export const RUN_REVIEW_CAP = 20;

/**
 * Builds the step list from the daily plan tasks. A step is listed only when its task is available with a count above
 * zero. `made_for_you` is not a step of the run, so it is never listed.
 */
export function buildDailyStepList(
  tasks: readonly ContentDailyPlanTask[],
): Pick<DailyStepList, "steps" | "totalEstimateMinutes"> {
  const steps: DailyStep[] = [];
  for (const kind of Object.keys(DAILY_STEP_ESTIMATE_MINUTES) as DailyStepKind[]) {
    const task = tasks.find((candidate) => candidate.kind === kind);
    const count = task?.count ?? 0;
    if (task?.available === true && count > 0) {
      steps.push({ kind, count, estimateMinutes: DAILY_STEP_ESTIMATE_MINUTES[kind] });
    }
  }
  const totalEstimateMinutes = steps.reduce((sum, step) => sum + step.estimateMinutes, 0);
  return { steps, totalEstimateMinutes };
}
