/**
 * @file features/session/utils/runStep.ts
 * @description The daily run's steps (Epic 51 / Stories 51-6 to 51-9). The run has four steps on the frame: review every
 *   word (front, answer, miss, and newWord, newAnswer for an unstudied one), read one passage (read, read-rated), write
 *   the due characters (write, write-result) and use one word in a sentence; then the summary.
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

/** The step number shown as "Step n of 4". */
export function runStepNumber(step: RunStep): number {
  return STEP_NUMBER[step];
}

/** Progress as a percentage of the four steps, for the progress bar. */
export function runProgressPercent(step: RunStep): number {
  return (runStepNumber(step) / RUN_STEP_COUNT) * 100;
}

/** The first step of one word's review. */
export function reviewStep(isNew: boolean): RunStep {
  return isNew ? "newWord" : "front";
}
