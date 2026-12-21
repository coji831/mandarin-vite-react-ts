/**
 * @file features/exam-prep/constants.ts
 * @description Exam-prep constants (Epic 46 / Story 46-7). The authored parts mirror the backend `EXAM_PARTS`.
 */
import type { ExamPart } from "./types";

/** HSK level the picker starts mocks for. No per-learner level source exists yet, so the picker is fixed to level 1. */
export const EXAM_PICKER_LEVEL = 1;

/** Parts with authored items for HSK 1-2 (listening, reading); speaking and writing are not authored. */
export const AUTHORED_EXAM_PARTS: readonly ExamPart[] = ["listening", "reading"];

export const EXAM_PART_LABEL: Record<ExamPart, string> = {
  listening: "Listening",
  reading: "Reading",
};

export const EXAM_PART_DESCRIPTION: Record<ExamPart, string> = {
  listening: "Hear a word and choose its meaning.",
  reading: "Read a word and choose its meaning.",
};

/** Accuracy percent at or above which the headline band is "Pass range" (the backend prediction threshold). */
export const EXAM_PASS_PERCENT = 60;

export const EXAM_ERROR_MESSAGE = "We could not load the exam. Try again.";
export const EXAM_OFFLINE_MESSAGE = "You are offline. Reconnect to start or submit a mock.";
