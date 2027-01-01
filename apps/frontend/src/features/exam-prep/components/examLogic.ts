/**
 * @file features/exam-prep/components/examLogic.ts
 * @description Pure helpers for the exam-prep views (Epic 46 / Story 46-7; results mapping Epic 55 / Story 55-13): the
 * live-region text, the pass band, the results data for a scored mock or a stored sitting, and misses grouped by topic.
 */
import { EXAM_PASS_PERCENT } from "../constants";
import type { ExamSubmitStatus } from "../hooks";
import type {
  ExamMiss,
  ExamSittingView,
  MockItemResult,
  MockResultsData,
  MockScore,
  PredictionBand,
} from "../types";

/** The label for a miss with no authored topic. */
export const UNSORTED_TOPIC_LABEL = "Unsorted";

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

/** The results data for a mock just scored in the session. A miss is a wrong or an unanswered item. */
export function resultsFromScore(score: MockScore): MockResultsData {
  const misses = score.results
    .filter((result: MockItemResult) => !result.correct)
    .map((result) => ({
      itemId: result.itemId,
      topic: result.topic,
      selectedOptionId: result.selectedOptionId,
      correctOptionId: result.correctOptionId,
    }));
  return {
    correct: score.correct,
    total: score.total,
    scaledScore: score.scaledScore,
    passed: bandFor(score.scaledScore) === "pass",
    parts: score.parts,
    misses,
    missesRecorded: true,
    saved: score.persistence.saved,
  };
}

/** The results data for a stored past sitting, read as a whole mock. Pass comes from the server. */
export function resultsFromSitting(sitting: ExamSittingView): MockResultsData {
  const misses: ExamMiss[] = sitting.parts.flatMap((part) => part.misses ?? []);
  return {
    correct: sitting.correct,
    total: sitting.total,
    scaledScore: sitting.scaledScore,
    passed: sitting.passed,
    parts: sitting.parts.map((part) => ({
      part: part.part,
      correct: part.score,
      total: part.total,
    })),
    misses,
    missesRecorded: sitting.parts.every((part) => part.misses !== null),
    saved: true,
  };
}

export interface TopicMissCount {
  label: string;
  count: number;
}

/**
 * Misses grouped by topic: `null` reads as "Unsorted". Largest group first; "Unsorted" sorts last among equal counts.
 */
export function missesByTopic(misses: ExamMiss[]): TopicMissCount[] {
  const counts = new Map<string, number>();
  for (const miss of misses) {
    const label = miss.topic ?? UNSORTED_TOPIC_LABEL;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (a.label === UNSORTED_TOPIC_LABEL) return 1;
      if (b.label === UNSORTED_TOPIC_LABEL) return -1;
      return a.label.localeCompare(b.label);
    });
}
