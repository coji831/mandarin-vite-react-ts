/**
 * @file features/session/utils/runResume.ts
 * @description Restoring a saved daily run (Epic 51 / Story 51-9). Pure functions: which step a saved position can resume
 *   on for an item, and how many steps a saved position has left for Today's "steps left" line.
 *
 * stub: the run's queue length is not saved (the row holds the position only), so "steps left" counts the fixed batch of
 * `RUN_ITEM_COUNT` items and not the new word. It is exact only for a full batch; replaced when the step count is saved.
 */
import { RUN_ITEM_COUNT } from "../services/runService";
import { RUN_STEP_COUNT } from "../constants/runCopy";
import type { RunStep } from "./runStep";
import { runStepNumber } from "./runStep";

/** Steps a due item can rest on. */
const DUE_ITEM_STEPS: readonly RunStep[] = [
  "front",
  "answer",
  "miss",
  "read",
  "readRated",
  "write",
  "writeResult",
  "sentence",
];

/** Steps the unstudied new word can rest on (it has no front-miss path of its own). */
const NEW_ITEM_STEPS: readonly RunStep[] = [
  "newWord",
  "newAnswer",
  "read",
  "readRated",
  "write",
  "writeResult",
  "sentence",
];

/**
 * The step a saved position restores to for the item it points at. A saved step the item cannot rest on (for example a
 * new-word step on a due item) restores to the item's first step, so the learner never lands on a missing frame.
 */
export function restoreStep(saved: string, isNewItem: boolean): RunStep {
  const allowed = isNewItem ? NEW_ITEM_STEPS : DUE_ITEM_STEPS;
  const match = allowed.find((step) => step === saved);
  if (match) return match;
  return isNewItem ? "newWord" : "front";
}

/** Steps left in a saved run: the rest of the current item, then the full items after it in the fixed batch. */
export function runStepsLeft(itemIndex: number, step: RunStep | string): number {
  const current = RUN_STEP_COUNT - runStepNumber(step as RunStep);
  const laterItems = Math.max(0, RUN_ITEM_COUNT - 1 - itemIndex);
  return Math.max(0, current + laterItems * RUN_STEP_COUNT);
}
