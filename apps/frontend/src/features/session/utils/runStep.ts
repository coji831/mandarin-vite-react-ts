/**
 * @file features/session/utils/runStep.ts
 * @description The daily run's steps (Epic 51 / Stories 51-6 to 51-9). The run has four steps on the frame: review every
 *   word (front, answer, miss, and newWord, newAnswer for an unstudied one), read one passage (read, read-rated), write
 *   the due characters (write, write-result; HSK focus only, so an everyday run has three) and use one word in a sentence; then the summary.
 */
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

const STEP_NUMBER: Readonly<Record<RunStep, number>> = {
  front: 1,
  answer: 1,
  miss: 1,
  newWord: 1,
  newAnswer: 1,
  read: 2,
  readRated: 2,
  write: 3,
  writeResult: 3,
  sentence: RUN_STEP_COUNT,
  summary: RUN_STEP_COUNT,
};

/** The steps of one run: an everyday run writes nothing, so it has one step less. */
export function runStepTotal(writes: boolean): number {
  return writes ? RUN_STEP_COUNT : RUN_STEP_COUNT - 1;
}

/** The step number shown as "Step n of 4" (or "of 3"). */
export function runStepNumber(step: RunStep, writes = true): number {
  return Math.min(STEP_NUMBER[step], runStepTotal(writes));
}

/** Progress as a percentage of the run's steps, for the progress bar. */
export function runProgressPercent(step: RunStep, writes = true): number {
  return (runStepNumber(step, writes) / runStepTotal(writes)) * 100;
}

/** The first step of one word's review. */
export function reviewStep(isNew: boolean): RunStep {
  return isNew ? "newWord" : "front";
}
