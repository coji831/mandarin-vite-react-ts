/**
 * @file apps/backend/src/modules/preferences/types/first-run-preference.ts
 * @description First-visit skipped steps and their store seam (Epic 52 / Story 52-2). A signed-in learner's skip of the
 *   start question and of the listening practice is two nullable `User` dates; a guest keeps nothing here.
 */
import type { FirstRunStep } from "@mandarin/shared-types";

export const FIRST_RUN_STEP_VALUES: readonly FirstRunStep[] = ["start", "toneCheck"];

export function isFirstRunStep(value: unknown): value is FirstRunStep {
  return FIRST_RUN_STEP_VALUES.includes(value as FirstRunStep);
}

/**
 * The goal answers a skip of the start question records: the standard HSK track (horizon open, handwriting some).
 * `not_sure` is the honest objective for a learner who skipped the question; it routes to standard_hsk.
 */
export const SKIP_TRACK_ANSWERS = Object.freeze({
  objective: "not_sure",
  horizon: "open",
  handwriting: "some",
});

/** The two skip dates as stored; `null` means the step is not skipped. */
export interface FirstRunSkipRow {
  startSkippedAt: Date | null;
  toneCheckSkippedAt: Date | null;
}

export interface FirstRunStore {
  find(userId: string): Promise<FirstRunSkipRow>;
  /** Sets the step's skip date, or clears it with `null`. Touches no other column. */
  setSkip(userId: string, step: FirstRunStep, skippedAt: Date | null): Promise<void>;
}
