/**
 * @file features/session/utils/runResume.ts
 * @description Restoring a saved daily run (Epic 51 / Story 51-9). Pure functions: the position a saved row resumes on,
 *   and the steps it still has, for Today's resume card.
 */
import type { SessionRunSnapshot, SessionRunState } from "@mandarin/shared-types";
import { resolveSubsetCharacter } from "../../writing-practice";
import { reviewStep, runStepNumber, type RunStep } from "./runStep";

const REVIEW_STEPS: readonly string[] = ["front", "answer", "miss", "newWord", "newAnswer"];
const LATER_STEPS: readonly string[] = ["read", "readRated", "write", "sentence"];

export type RunPosition = { state: SessionRunState; index: number; step: RunStep };

/** The words of the run the write step asks for. */
export function writeItems(state: Pick<SessionRunState, "items">) {
  return state.items.filter((item) => resolveSubsetCharacter(item.character) !== "");
}

export function countWriteWords(items: SessionRunState["items"]): number {
  return writeItems({ items }).length;
}

/**
 * The position a saved row resumes on, or null when the row has no words to resume. A write result is not kept, so it
 * resumes on its write step. A review step that does not fit its word resumes on that word's first step.
 */
export function restorePosition(saved: SessionRunSnapshot, writes = true): RunPosition | null {
  const { state, itemIndex } = saved;
  if (!state || state.items.length === 0 || itemIndex >= state.items.length) return null;
  let step = saved.step === "writeResult" ? "write" : saved.step;
  // A write step with no character left to write has nothing to show.
  if (step === "write" && (!writes || state.writeIndex >= writeItems(state).length)) {
    step = "sentence";
  }
  const isNew = state.items[itemIndex].isNew;
  if (LATER_STEPS.includes(step)) return { state, index: itemIndex, step: step as RunStep };
  const fits =
    REVIEW_STEPS.includes(step) && (step === "newWord" || step === "newAnswer") === isNew;
  return { state, index: itemIndex, step: fits ? (step as RunStep) : reviewStep(isNew) };
}

/** "Review, reading, one sentence": the parts of the run a saved row still has. */
export function remainingParts(saved: SessionRunSnapshot, writes = true): string {
  const current = runStepNumber(saved.step as RunStep) || 1;
  const toWrite = writes && saved.state ? writeItems(saved.state).length > 0 : false;
  const parts = [
    ...(current <= 1 ? ["Review"] : []),
    ...(current <= 2 ? ["reading"] : []),
    ...(current <= 3 && toWrite ? ["writing"] : []),
    "one sentence",
  ];
  const line = parts.join(", ");
  return line.charAt(0).toUpperCase() + line.slice(1);
}
