/**
 * @file features/exam-prep/types.ts
 * @description Frontend types for the exam-prep surface (Epic 46 / Story 46-7; whole-mock contract Epic 55 / Story
 * 55-12). Mirrors the response shapes of the `/v1/exam-prep` routes in `apps/backend/src/modules/exam-prep/types`;
 * the backend owns the contract. A mock is one 40-item set (20 listening, 20 reading) on one clock.
 */

export type ExamPart = "listening" | "reading";

export interface ExamOption {
  id: string;
  text: string;
}

export interface ExamItem {
  itemId: string;
  /** The part this item belongs to; the mock lists the listening block first. */
  part: ExamPart;
  /** Reading shows `text`; listening sends `text` to TTS. */
  prompt: { kind: "text" | "audio"; text: string };
  options: ExamOption[];
}

/** `POST mocks/start` data: the whole mock, both parts, one clock. */
export interface MockExam {
  mockId: string;
  level: number;
  seed: number;
  levelLabel: { level: number; syllabus: string; cumulativeWords: number };
  timeLimitSeconds: number;
  items: ExamItem[];
}

export interface ExamAnswer {
  itemId: string;
  optionId: string;
}

export interface MockItemResult {
  itemId: string;
  part: ExamPart;
  /** The authored topic; `null` for an untagged item, shown as "Unsorted". */
  topic: string | null;
  correct: boolean;
  selectedOptionId: string | null;
  correctOptionId: string;
}

export interface ExamPersistence {
  saved: boolean;
  retryable: boolean;
}

/** One part's share of a scored mock. */
export interface MockPartScore {
  part: ExamPart;
  correct: number;
  total: number;
}

/** `POST mocks/submit` data: the whole mock, scored together. */
export interface MockScore {
  mockId: string;
  level: number;
  seed: number;
  total: number;
  correct: number;
  unanswered: number;
  scaledScore: number;
  parts: MockPartScore[];
  results: MockItemResult[];
  persistence: ExamPersistence;
}

/** One miss on a stored sitting: the item, its topic (null = "Unsorted"), and both answers. */
export interface ExamMiss {
  itemId: string;
  topic: string | null;
  selectedOptionId: string | null;
  correctOptionId: string;
}

/** One part of a stored sitting. `misses` is null on a row written before misses were recorded. */
export interface ExamSittingPartView {
  part: ExamPart;
  score: number;
  total: number;
  scaledScore: number;
  misses: ExamMiss[] | null;
}

/**
 * A past exam shown as a whole mock (`GET attempts/:sittingId`). `complete` is false for a legacy sitting holding one
 * part; `passed` is null then, because a half-mock has no pass or fail.
 */
export interface ExamSittingView {
  sittingId: string;
  level: number;
  completedAt: string;
  complete: boolean;
  total: number;
  correct: number;
  scaledScore: number;
  passThreshold: number;
  passed: boolean | null;
  parts: ExamSittingPartView[];
}

/**
 * The results screen's data: one shape for a mock just scored in the session and for a past sitting. `passed` is null
 * for an incomplete past sitting. `missesRecorded` is false for a stored sitting with no misses kept (before 55-5).
 */
export interface MockResultsData {
  correct: number;
  total: number;
  scaledScore: number;
  passed: boolean | null;
  parts: MockPartScore[];
  misses: ExamMiss[];
  missesRecorded: boolean;
  saved: boolean;
}

/** `GET attempts` row. */
export interface ExamAttempt {
  id: string;
  level: number;
  part: ExamPart;
  score: number;
  total: number;
  scaledScore: number;
  completedAt: string;
}

/** A guest's session-local attempt, sent to the prediction route. */
export interface GuestAttempt {
  part: ExamPart;
  score: number;
  total: number;
  completedAt: string;
}

export type PredictionBand = "pass" | "not_yet";

export type PartPrediction =
  | { part: ExamPart; status: "none" }
  | { part: ExamPart; status: "predicted"; predictedScore: number; band: PredictionBand };

export interface ScorePrediction {
  level: number;
  parts: PartPrediction[];
}

export interface ExamSummary {
  text: string;
  source: "llm" | "deterministic";
  quotaExhausted: boolean;
  resetAt: string | null;
}

/** Start states for the mock intro. `empty` is the 404 for a mock with no authored items. */
export type ExamStartStatus = "idle" | "loading" | "empty" | "error" | "offline";

/** Results data states for the history and prediction blocks. */
export type ExamLoadStatus = "loading" | "ready" | "error";
