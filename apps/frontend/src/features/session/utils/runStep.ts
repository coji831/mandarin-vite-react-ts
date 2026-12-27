/**
 * @file features/session/utils/runStep.ts
 * @description The daily run's step machine (Epic 51 / Story 51-6). Pure transitions: front, answer, miss, read,
 *   read-rated and sentence, then the summary placeholder that 51-8 replaces. The write step (51-7) is not in the
 *   machine yet: read goes to sentence.
 */
import type { Rating } from "../../review/types";
import { RUN_STEP_COUNT } from "../constants/runCopy";

export type RunStep =
  | "front"
  | "answer"
  | "miss"
  | "read"
  | "readRated"
  | "write"
  | "writeResult"
  | "sentence"
  | "summary";

/**
 * The step number shown as "Step n of 4"; answer and miss share step 2, and read, read-rated, write and write-result
 * share step 3 (the write step adds no count to the frame).
 */
export function runStepNumber(step: RunStep): number {
  switch (step) {
    case "front":
      return 1;
    case "answer":
    case "miss":
      return 2;
    case "read":
    case "readRated":
    case "write":
    case "writeResult":
      return 3;
    case "sentence":
    case "summary":
      return RUN_STEP_COUNT;
  }
}

/** Where a rating leads: Again goes to the miss step, Good and Easy to read-rated. */
export function stepAfterRating(rating: Rating): RunStep {
  return rating === "again" ? "miss" : "readRated";
}

/** Progress as a percentage of the four steps, for the progress bar. */
export function runProgressPercent(step: RunStep): number {
  return (runStepNumber(step) / RUN_STEP_COUNT) * 100;
}
