/**
 * @file features/progress/types/studyHistory.ts
 * @description The rows the past-exams page draws (Epic 53 / Story 53-4). Each type mirrors the server's response for its
 *   read: `GET /v1/exam-prep/attempts` (mock exams, newest first, `{ success, data }`) and `GET /v1/quiz/attempts`
 *   (completed quiz attempts, newest `completedAt` first, at most 20, plain array).
 */

export interface ExamAttemptRow {
  id: string;
  level: number;
  part: string;
  score: number;
  total: number;
  scaledScore: number;
  completedAt: string;
}

export interface QuizAttemptRow {
  id: string;
  quizType: string;
  totalScore: number | null;
  maxScore: number | null;
  completedAt: string | null;
}
