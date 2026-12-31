/**
 * @file features/exam-prep/services/examPrepService.ts
 * @description Exam-prep API service (Epic 46 / Story 46-7; whole-mock contract Epic 55 / Story 55-12). The only file
 * in the feature that calls `apiClient`. Routes come from `ROUTE_PATTERNS` (`examPrepMockStart`,
 * `examPrepMockSubmit`, `examPrepAttempts`, `examPrepPredictions`, `examPrepSummaries`). A mock with no authored
 * items is a 404; `isNotFound` reads that status.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type {
  ExamAnswer,
  ExamAttempt,
  ExamSittingView,
  ExamSummary,
  GuestAttempt,
  MockExam,
  MockScore,
  ScorePrediction,
} from "../types";

interface Envelope<T> {
  success: true;
  data: T;
}

/** The mock reference the submit and summary routes take: the level and seed the mock was started with. */
export interface MockRef {
  level: number;
  seed: number;
}

/** Starts the whole mock (40 items, one clock). `seed` is optional; the server draws one when absent. */
export async function startMock(level: number, seed?: number): Promise<MockExam> {
  const response = await apiClient.post<Envelope<MockExam>>(ROUTE_PATTERNS.examPrepMockStart, {
    level,
    ...(seed === undefined ? {} : { seed }),
  });
  return response.data.data;
}

export async function submitMock(ref: MockRef, answers: ExamAnswer[]): Promise<MockScore> {
  const response = await apiClient.post<Envelope<MockScore>>(ROUTE_PATTERNS.examPrepMockSubmit, {
    ...ref,
    answers,
  });
  return response.data.data;
}

export async function fetchAttempts(): Promise<ExamAttempt[]> {
  const response = await apiClient.get<Envelope<ExamAttempt[]>>(ROUTE_PATTERNS.examPrepAttempts);
  return response.data.data;
}

/** One past exam as a whole mock, with its misses. The route's `:sittingId` is filled from the id. */
export async function fetchSitting(sittingId: string): Promise<ExamSittingView> {
  const url = ROUTE_PATTERNS.examPrepAttempt.replace(":sittingId", encodeURIComponent(sittingId));
  const response = await apiClient.get<Envelope<ExamSittingView>>(url);
  return response.data.data;
}

export async function fetchPrediction(
  level: number,
  attempts?: GuestAttempt[],
): Promise<ScorePrediction> {
  const response = await apiClient.post<Envelope<ScorePrediction>>(
    ROUTE_PATTERNS.examPrepPredictions,
    { level, ...(attempts ? { attempts } : {}) },
  );
  return response.data.data;
}

export async function fetchSummary(ref: MockRef, answers: ExamAnswer[]): Promise<ExamSummary> {
  const response = await apiClient.post<Envelope<ExamSummary>>(ROUTE_PATTERNS.examPrepSummaries, {
    ...ref,
    answers,
  });
  return response.data.data;
}

/** True when a failed call is the 404 empty state (no authored items for the mock). */
export function isNotFound(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  return (error as { status?: unknown }).status === 404;
}
