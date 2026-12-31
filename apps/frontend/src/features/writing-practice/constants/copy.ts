/**
 * @file constants/copy.ts
 * @description Copy for the writing practice (Epic 36 / Story 36-3; Epic 55 / Story 55-11): the write frame, its result,
 * the trace overlay and the rating errors.
 */
import type { TraceStep } from "../types";

export const TRACE_STEPS: readonly TraceStep[] = ["watch", "trace", "reveal", "grade"];

export const SUBSET_COPY =
  "Official HSK 1–2 Writing Subset: 102 chars (80% of study focuses on recognition)";

export const WRITE_TITLE = "Writing";
export const WRITE_DESCRIPTION = "Write the character from memory, then check your strokes.";
export const WRITE_LEVEL_LABEL = "HSK level";
export const WRITE_PICK_LABEL = "Character";
export const WRITE_PROMPT = "Write the character from memory. Pick one:";
export const LOADING_STROKES_MESSAGE = "Loading the stroke data...";
export const NO_STROKE_DATA_TITLE = "No stroke data for this character";
export const NO_STROKE_DATA_DESCRIPTION =
  "Check your writing against the character yourself, then choose a grade.";
export const SHOW_STROKES_LABEL = "Show strokes";
export const HIDE_STROKES_LABEL = "Hide strokes";
export const CLEAR_LABEL = "Clear";
export const CHECK_LABEL = "Check";
export const BACK_LABEL = "Back";
export const GOT_IT_LABEL = "Got it";
export const MISSED_IT_LABEL = "Missed it";
export const DONE_LABEL = "Done";
export const NEXT_CHARACTER_LABEL = "Next character";
export const SAVING_GRADE_MESSAGE = "Saving your grade...";

export const RESULT_TONE_GOT_IT = "Marked as got it.";
export const RESULT_TONE_MISSED = "Marked as missed. Practise it again.";

export function correctStrokesCopy(correct: number, total: number): string {
  return `Correct: ${correct} of ${total} strokes.`;
}

export const OVERLAY_LABEL = "Drawing area. Draw the character with a pointer or finger.";

export const RATING_ERROR_MESSAGES = {
  suppressed: "Handwriting practice is switched off for your current study track.",
  notInSubset: "This character is not part of the writing subset.",
  auth: "Sign in to save your grade.",
  generic: "Could not save your grade. Try again.",
} as const;
