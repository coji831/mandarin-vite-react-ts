/**
 * @file apps/backend/src/modules/assistant/services/DailyPlanRuleScheduler.ts
 * @description Rule scheduler for the daily plan (Epic 44 / Story 44-04). A pure function over the learner's counts:
 *   the review-due count, the unstudied HSK 1-2 word count and whether the studied set holds vocabulary. It has no
 *   clock, no I/O and no model call; the service evaluates it at request time, so there is no background job.
 *
 *   Rules:
 *     - `review_due`: the due count, available when above zero.
 *     - `new_words`: the unstudied count capped at `DAILY_NEW_WORDS_TARGET`, available when above zero. It is zero
 *       until the learner has a studied set, so a cold start schedules no new words.
 *     - `made_for_you`: available when the studied set holds vocabulary (the same gate as the 44-03 builder).
 *   A plan with no available task is the empty plan, and the service returns it without a model call.
 */

import type { ContentDailyPlanTask } from "@mandarin/shared-types";
import { DAILY_NEW_WORDS_TARGET } from "../types/daily-plan.js";

/** The counts the rules read. Every field is a non-negative integer. */
export interface DailyPlanRuleInput {
  /** Due SRS rows for the learner (`ReviewRepository.countDue`). */
  reviewDueCount: number;
  /** HSK 1-2 words the studied set does not yet hold. */
  unstudiedWordCount: number;
  /** True when the studied set holds at least one vocabulary word. */
  hasStudiedVocabulary: boolean;
}

function assertNonNegativeInteger(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`Failed to schedule daily plan: ${name} must be a non-negative integer`);
  }
}

/** The three task rows of the daily plan, in display order. */
export function scheduleDailyPlanTasks(input: DailyPlanRuleInput): ContentDailyPlanTask[] {
  assertNonNegativeInteger("reviewDueCount", input.reviewDueCount);
  assertNonNegativeInteger("unstudiedWordCount", input.unstudiedWordCount);

  const newWordsCount = input.hasStudiedVocabulary
    ? Math.min(DAILY_NEW_WORDS_TARGET, input.unstudiedWordCount)
    : 0;

  return [
    {
      kind: "review_due",
      count: input.reviewDueCount,
      available: input.reviewDueCount > 0,
    },
    {
      kind: "new_words",
      count: newWordsCount,
      available: newWordsCount > 0,
    },
    {
      kind: "made_for_you",
      count: null,
      available: input.hasStudiedVocabulary,
    },
  ];
}

/** True when no task is available: the cold start or a learner with nothing due and no studied vocabulary. */
export function isEmptyDailyPlan(tasks: readonly ContentDailyPlanTask[]): boolean {
  return tasks.every((task) => !task.available);
}

/** The count of one task kind, or 0 when the kind has no count (`made_for_you`). */
export function dailyPlanTaskCount(
  tasks: readonly ContentDailyPlanTask[],
  kind: ContentDailyPlanTask["kind"],
): number {
  const task = tasks.find((candidate) => candidate.kind === kind);
  return task?.count ?? 0;
}
