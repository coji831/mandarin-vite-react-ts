/**
 * @file features/exam-prep/components/examLogic.ts
 * @description Pure helpers for the exam-prep views (Epic 46 / Story 46-7): the live-region text and the band word.
 */
import { EXAM_PASS_PERCENT } from "../constants";
import type { ExamSubmitStatus } from "../hooks";
import type { PredictionBand } from "../types";

export const BAND_LABEL: Record<PredictionBand, string> = {
  pass: "Pass range",
  not_yet: "Not yet",
};

/** The text the polite live region reads. Empty until something worth announcing happens. */
export function examAnnouncement(
  timeUp: boolean,
  submitStatus: ExamSubmitStatus,
  online: boolean,
): string {
  if (submitStatus === "submitting") return "Submitting your answers.";
  if (submitStatus === "error")
    return "Your answers could not be submitted. Your answers are kept.";
  if (timeUp && !online)
    return "Time is up. Your answers are kept and will be submitted when you reconnect.";
  if (timeUp) return "Time is up. Submitting your answers.";
  return "";
}

/** The band word for a scaled score, using the same threshold the backend prediction uses. */
export function bandFor(scaledScore: number): PredictionBand {
  return scaledScore >= EXAM_PASS_PERCENT ? "pass" : "not_yet";
}
