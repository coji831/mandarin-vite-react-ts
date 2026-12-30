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
  read: 3,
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

const DAY_MS = 86_400_000;

/** A finished curated text, as the readers repository reports it: the passage and when it was finished. */
export interface FinishedPassageRow {
  passageId: string;
  completedAt: Date | null;
}

/**
 * Parses `tzOffsetMinutes` (Epic 54 / Story 54-6). Missing is 0 (UTC). A value that is not a whole number of minutes
 * from -840 to 840 (the range Progress uses, epic 53) is null, and the controller answers 400.
 */
export function parseDailyStepTzOffset(raw: unknown): number | null {
  if (raw === undefined) return 0;
  if (typeof raw !== "string" || !/^-?\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value >= -840 && value <= 840 ? value : null;
}

/**
 * The start of the caller's local day, in epoch ms. `tzOffsetMinutes` is minutes east of UTC (the same rule as Progress,
 * epic 53). A device at UTC+9 passes 540.
 */
export function localDayStartMs(nowMs: number, tzOffsetMinutes: number): number {
  const offsetMs = tzOffsetMinutes * 60_000;
  return Math.floor((nowMs + offsetMs) / DAY_MS) * DAY_MS - offsetMs;
}

/**
 * Whether the read step is offered (Epic 54 / Story 54-6): the learner has an unfinished curated HSK 1 text and has
 * finished no text today. "Finished today" uses the caller's local day. A finished text counts in Progress and drops the
 * read step for the day. Only "Finish reading" sets a finish (the repository returns completed rows only).
 */
export function readStepAvailable(input: {
  curatedPassageIds: readonly string[];
  finished: readonly FinishedPassageRow[];
  nowMs: number;
  tzOffsetMinutes: number;
}): boolean {
  const dayStart = localDayStartMs(input.nowMs, input.tzOffsetMinutes);
  const finishedToday = input.finished.some(
    (row) =>
      row.completedAt !== null &&
      row.completedAt.getTime() >= dayStart &&
      row.completedAt.getTime() < dayStart + DAY_MS,
  );
  if (finishedToday) return false;
  const finishedIds = new Set(input.finished.map((row) => row.passageId));
  return input.curatedPassageIds.some((id) => !finishedIds.has(id));
}

/**
 * Builds the step list from the daily plan tasks. A step is listed only when its task is available with a count above
 * zero. `made_for_you` is not a step of the run, so it is never listed.
 *
 * The read step (Epic 54 / Story 54-6) is not a plan task: the caller passes `readAvailable` when the learner has an
 * unfinished curated text and has finished none today. It is one item, listed last, after the word steps.
 */
export function buildDailyStepList(
  tasks: readonly ContentDailyPlanTask[],
  options: { readAvailable?: boolean } = {},
): Pick<DailyStepList, "steps" | "totalEstimateMinutes"> {
  const steps: DailyStep[] = [];
  for (const kind of ["review_due", "new_words"] as const) {
    const task = tasks.find((candidate) => candidate.kind === kind);
    const count = task?.count ?? 0;
    if (task?.available === true && count > 0) {
      steps.push({ kind, count, estimateMinutes: DAILY_STEP_ESTIMATE_MINUTES[kind] });
    }
  }
  if (options.readAvailable === true) {
    steps.push({ kind: "read", count: 1, estimateMinutes: DAILY_STEP_ESTIMATE_MINUTES.read });
  }
  const totalEstimateMinutes = steps.reduce((sum, step) => sum + step.estimateMinutes, 0);
  return { steps, totalEstimateMinutes };
}
