/**
 * @file features/session/utils/runStep.ts
 * @description The daily run's steps (Epic 51 / Stories 51-6 to 51-9; read step shape Epic 54 / Story 54-6). The run has up
 *   to four parts on the frame: review every word (front, answer, miss, and newWord, newAnswer for an unstudied one), read
 *   one passage (read, read-rated; absent when no text is left), write the due characters (write, write-result; HSK focus
 *   only) and use one word in a sentence; then the summary. The numbers count only the parts the run shows ("Step 1 of 3"
 *   when the read part is skipped).
 */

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

/** Which parts of the run are on screen. The step numbers and the progress bar come from these. */
export type RunShape = {
  /** The word review and the sentence step: false when nothing is due or new. */
  review: boolean;
  /** The read step: false when no text is left to read. */
  read: boolean;
  /** The write step: false for an everyday run, or when there is nothing to write. */
  writes: boolean;
};

/** Every part is on screen: the HSK run with a text to read. */
export const FULL_RUN_SHAPE: RunShape = { review: true, read: true, writes: true };

/** The steps of one run, counted from the parts it shows: review and sentence count as two, read and write as one each. */
export function runStepTotal(shape: RunShape = FULL_RUN_SHAPE): number {
  return (shape.review ? 2 : 0) + (shape.read ? 1 : 0) + (shape.writes ? 1 : 0);
}

/** The step number shown as "Step n of total". Each step's number follows the parts before it that are on screen. */
export function runStepNumber(step: RunStep, shape: RunShape = FULL_RUN_SHAPE): number {
  const review = shape.review ? 1 : 0;
  const read = shape.read ? 1 : 0;
  const total = runStepTotal(shape);
  switch (step) {
    case "front":
    case "answer":
    case "miss":
    case "newWord":
    case "newAnswer":
      return 1;
    case "read":
    case "readRated":
      return review + 1;
    case "write":
    case "writeResult":
      return review + read + 1;
    case "sentence":
    case "summary":
      return total;
  }
}

/** Progress as a percentage of the run's steps, for the progress bar. */
export function runProgressPercent(step: RunStep, shape: RunShape = FULL_RUN_SHAPE): number {
  return (runStepNumber(step, shape) / runStepTotal(shape)) * 100;
}

/** The first step of one word's review. */
export function reviewStep(isNew: boolean): RunStep {
  return isNew ? "newWord" : "front";
}
