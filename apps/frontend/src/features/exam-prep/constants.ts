/**
 * @file features/exam-prep/constants.ts
 * @description Exam-prep constants (Epic 46 / Story 46-7; whole-mock copy Epic 55 / Story 55-12). The part labels
 * mirror the backend `EXAM_PARTS`.
 */
import type { ExamPart } from "./types";

/** HSK level the mock intro starts. No per-learner level source exists yet, so the mock is fixed to level 1. */
export const EXAM_MOCK_LEVEL = 1;

export const EXAM_PART_LABEL: Record<ExamPart, string> = {
  listening: "Listening",
  reading: "Reading",
};

/** Accuracy percent at or above which the headline band is "Pass range" (the backend prediction threshold). */
export const EXAM_PASS_PERCENT = 60;

export const EXAM_INTRO_COPY =
  "40 questions, about 20 minutes. Optional. It does not lock or unlock anything.";
export const EXAM_LEAVE_TITLE = "Leave the test?";
export const EXAM_LEAVE_COPY = "Your answers so far will be lost.";

export const EXAM_ERROR_MESSAGE = "We could not load the exam. Try again.";
export const EXAM_OFFLINE_MESSAGE = "You are offline. Reconnect to start or submit a mock.";
