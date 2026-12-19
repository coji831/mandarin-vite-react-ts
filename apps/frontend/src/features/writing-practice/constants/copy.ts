/**
 * @file constants/copy.ts
 * @description Step and error copy for the trace-and-self-grade canvas (Epic 36 / Story 36-3).
 */
import type { TraceStep } from "../types";

export const TRACE_STEPS: readonly TraceStep[] = ["watch", "trace", "reveal", "grade"];

export const SUBSET_COPY =
  "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)";
export const SUBSET_PICKER_LABEL = "Writing subset characters";

export const PROGRESS_LABEL = "Writing practice progress";

export const STEP_COPY: Record<TraceStep, { title: string; description: string; cta: string }> = {
  watch: {
    title: "Watch the strokes",
    description: "Follow the guide to see the stroke order.",
    cta: "Start tracing",
  },
  trace: {
    title: "Trace the character",
    description: "Draw over the faint outline with your finger or pointer.",
    cta: "Reveal reference",
  },
  reveal: {
    title: "Compare with the reference",
    description: "Your drawing stays on top of the reference strokes.",
    cta: "Grade my trace",
  },
  grade: {
    title: "How did it go?",
    description: "Choose the grade that matches your trace.",
    cta: "",
  },
};

export const GRADE_LABELS = {
  needs_practice: "Needs practice",
  got_it: "Got it",
} as const;

export const CLEAR_LABEL = "Clear drawing";
export const RESTART_LABEL = "Practise again";
export const SAVED_MESSAGE = "Grade saved.";
export const SAVING_MESSAGE = "Saving your grade...";
export const NO_CHARACTER_MESSAGE = "Choose a character to practise.";
export const OVERLAY_LABEL = "Drawing area. Draw over the outline with a pointer or finger.";

export function stepEyebrow(index: number, count: number): string {
  return `Step ${index} of ${count}`;
}

export const RATING_ERROR_MESSAGES = {
  suppressed: "Handwriting practice is switched off for your current study track.",
  notInSubset: "This character is not part of the writing subset.",
  auth: "Sign in to save your grade.",
  generic: "Could not save your grade. Try again.",
} as const;
