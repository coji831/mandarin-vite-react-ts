/**
 * @file constants/copy.ts
 * @description Copy for the writing practice (Epic 36 / Story 36-3; Epic 55 / Story 55-11): the write frame, its result,
 * the trace overlay and the rating errors.
 */
import type { TraceStep } from "../types";

export const TRACE_STEPS: readonly TraceStep[] = ["watch", "trace", "reveal", "grade"];

export const WRITE_TITLE = "Writing";
export const WRITE_PICK_LABEL = "Character";
export const WRITING_AREA_LABEL = "writing area";
export const REPORT_LABEL = "Report";
export const FACTS_ERROR_TITLE = "The characters could not load.";
export const RETRY_LABEL = "Try again";
export const SIGN_IN_TO_SAVE = "Sign in to save your progress.";
export const SAVED_MESSAGE = "Saved.";
export const LOADING_STROKES_MESSAGE = "Loading the stroke data...";
export const NO_STROKE_DATA_TITLE = "No stroke data for this character";
export const NO_STROKE_DATA_DESCRIPTION =
  "Check your writing against the character yourself, then choose a grade.";
export const SHOW_STROKES_LABEL = "Show strokes";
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

export function writePickHeading(level: number): string {
  return `Official list, level ${level}. Pick one:`;
}

export function writePrompt(pinyin: string, meaning: string): string {
  return `Write the character for ${pinyin} · ${meaning}`;
}

export function correctStrokesCopy(correct: number, total: number): string {
  return `Correct: ${correct} of ${total} strokes, in order.`;
}

export function strokeProgressCopy(written: number, total: number, mistakes: number): string {
  const missed = mistakes === 0 ? "" : ` ${mistakes} missed.`;
  return `${written} of ${total} strokes.${missed}`;
}

export const OVERLAY_LABEL = "Drawing area. Draw the character with a pointer or finger.";

export const RATING_ERROR_MESSAGES = {
  suppressed: "Handwriting practice is switched off for your current study track.",
  notInSubset: "This character is not part of the writing subset.",
  auth: "Sign in to save your grade.",
  generic: "Could not save your grade. Try again.",
} as const;
