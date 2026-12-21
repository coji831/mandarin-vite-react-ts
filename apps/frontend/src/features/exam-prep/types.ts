/**
 * @file features/exam-prep/types.ts
 * @description Frontend types for the exam-prep surface (Epic 46 / Story 46-7). Mirrors the response shapes of the
 * `/v1/exam-prep` routes in `apps/backend/src/modules/exam-prep/types`; the backend owns the contract.
 */

export type ExamPart = "listening" | "reading";

export interface ExamOption {
  id: string;
  text: string;
}

export interface ExamItem {
  itemId: string;
  /** Reading shows `text`; listening sends `text` to TTS. */
  prompt: { kind: "text" | "audio"; text: string };
  options: ExamOption[];
}

/** `POST mocks/start` data. */
export interface MockExam {
  mockId: string;
  level: number;
  part: ExamPart;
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
  correct: boolean;
  selectedOptionId: string | null;
  correctOptionId: string;
}

export interface ExamPersistence {
  saved: boolean;
  retryable: boolean;
}

/** `POST mocks/submit` data. */
export interface MockScore {
  mockId: string;
  level: number;
  part: ExamPart;
  seed: number;
  total: number;
  correct: number;
  unanswered: number;
  scaledScore: number;
  results: MockItemResult[];
  persistence: ExamPersistence;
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

/** Picker states. `empty` is the 404 for a part with no authored items. */
export type ExamPickerStatus = "idle" | "loading" | "empty" | "error" | "offline";

/** Results data states for the history and prediction blocks. */
export type ExamLoadStatus = "loading" | "ready" | "error";
