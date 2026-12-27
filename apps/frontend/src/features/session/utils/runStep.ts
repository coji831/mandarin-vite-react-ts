/**
 * @file features/session/utils/runStep.ts
 * @description The daily run's step machine (Epic 51 / Stories 51-6 to 51-8). Pure transitions: front, answer, miss,
 *   read, read-rated, write, write-result and sentence for a due item; newWord and newAnswer for the unstudied word the
 *   run adds at the end; then the summary. A new word's Again goes to read (not miss), per the 51-8 frame.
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
  | "newWord"
  | "newAnswer"
  | "summary";

/**
 * The step number shown as "Step n of 4"; answer and miss share step 2, and read, read-rated, write and write-result
 * share step 3 (the write step adds no count to the frame).
 */
export function runStepNumber(step: RunStep): number {
  switch (step) {
    case "front":
    case "newWord":
      return 1;
    case "newAnswer":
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

/** Where a new word's rating leads: Again goes to read (the new word has no miss step), Good and Easy to read-rated. */
export function stepAfterNewRating(rating: Rating): RunStep {
  return rating === "again" ? "read" : "readRated";
}

/** Progress as a percentage of the four steps, for the progress bar. */
export function runProgressPercent(step: RunStep): number {
  return (runStepNumber(step) / RUN_STEP_COUNT) * 100;
}
