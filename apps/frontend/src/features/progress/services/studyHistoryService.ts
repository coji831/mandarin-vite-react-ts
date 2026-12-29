/**
 * @file features/progress/services/studyHistoryService.ts
 * @description The only `apiClient` callers for the past-exams page (Epic 53 / Story 53-4): the mock exam history and
 *   the completed quiz attempts. The hook calls these; components never import `apiClient`.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type { ExamAttemptRow, QuizAttemptRow } from "../types/studyHistory";

/** GET /v1/exam-prep/attempts: the learner's mock exams, newest first. */
export async function fetchExamAttempts(): Promise<ExamAttemptRow[]> {
  const response = await apiClient.get<{ success: true; data: ExamAttemptRow[] }>(
    "/v1/exam-prep/attempts",
  );
  return response.data.data;
}

/** GET /v1/quiz/attempts: the learner's completed quiz attempts, newest first (at most 20). */
export async function fetchQuizAttempts(): Promise<QuizAttemptRow[]> {
  const response = await apiClient.get<QuizAttemptRow[]>(ROUTE_PATTERNS.quizAttempts);
  return response.data;
}
