/**
 * @file apps/backend/src/modules/exam-prep/types/index.ts
 * @description Public types for the exam-prep module (Epic 46 / Story 46-4).
 */
import type { HskSyllabus } from "@mandarin/shared-constants";

/** The exam parts with authored items for HSK 1-2 (speaking is HSKK from level 3, writing is not authored). */
export const EXAM_PARTS = ["listening", "reading"] as const;
export type ExamPart = (typeof EXAM_PARTS)[number];

/** HSK levels the 2025 syllabus count series covers (1-6; the 7-9 band is deferred). */
export const EXAM_LEVELS = [1, 2, 3, 4, 5, 6] as const;

/** Options per item: one key and three distractors. */
export const OPTION_COUNT = 4;
/** Items per part of one mock (owner decision, epic 55: 20 listening and 20 reading). A short pool is an error, never a shorter mock. */
export const MOCK_ITEMS_PER_PART = 20;
/** Items in one whole mock: both parts, one clock (owner decision, epic 55: 40 questions). */
export const MOCK_ITEM_COUNT = MOCK_ITEMS_PER_PART * EXAM_PARTS.length;
/** Time limit for the whole mock, both parts (owner decision, epic 55): 1200 seconds, 20 minutes. */
export const MOCK_TIME_LIMIT_SECONDS = 1200;

/** An authored word row with every field a mock item needs. `topic` is null for an untagged row ("Unsorted"). */
export interface ExamItemRecord {
  id: string;
  simplified: string;
  pinyin: string;
  meaning: string;
  topic: string | null;
}

/** Read port for the authored items of one HSK level. */
export interface ExamItemSource {
  findAuthoredWords(level: number): Promise<ExamItemRecord[]>;
}

/** Resolves the syllabus a mock is labelled with; `"2025"` is the only selectable value. */
export interface SyllabusSource {
  resolve(): Promise<HskSyllabus>;
}

export type ExamPromptKind = "text" | "audio";

export interface ExamPrompt {
  kind: ExamPromptKind;
  /** Reading: the word shown. Listening: the text the client sends to `POST /v1/tts`. */
  text: string;
}

export interface ExamOption {
  id: string;
  text: string;
}

/** An item as served to the learner: no answer key. `part` says which 20-item block it belongs to. */
export interface ExamItemView {
  itemId: string;
  part: ExamPart;
  prompt: ExamPrompt;
  options: ExamOption[];
}

/** An item as assembled server-side, with its key and its authored topic (server-only, never served). */
export interface AssembledItem extends ExamItemView {
  correctOptionId: string;
  topic: string | null;
}

export type TimeLimitSource = "mock_contract";

export interface AssembledMock {
  level: number;
  seed: number;
  timeLimitSeconds: number;
  timeLimitSource: TimeLimitSource;
  items: AssembledItem[];
}

export interface LevelLabel {
  level: number;
  syllabus: HskSyllabus;
  cumulativeWords: number;
  newWords: number;
  recognitionCharacters: number;
}

/** `POST /v1/exam-prep/mocks/start` response data. */
export interface MockExamView {
  mockId: string;
  level: number;
  seed: number;
  levelLabel: LevelLabel;
  timeLimitSeconds: number;
  timeLimitSource: TimeLimitSource;
  /** Both parts, listening block first, `MOCK_ITEMS_PER_PART` items each. */
  items: ExamItemView[];
}

export interface MockAnswer {
  itemId: string;
  optionId: string;
}

export interface MockItemResult {
  itemId: string;
  part: ExamPart;
  topic: string | null;
  correct: boolean;
  selectedOptionId: string | null;
  correctOptionId: string;
}

/** One miss kept on a stored attempt: the item, its topic (null = "Unsorted"), and both answers. */
export interface ExamMiss {
  itemId: string;
  topic: string | null;
  selectedOptionId: string | null;
  correctOptionId: string;
}

/** One part's share of a scored mock: `correct` of `total` (always `MOCK_ITEMS_PER_PART`). */
export interface MockPartScore {
  part: ExamPart;
  correct: number;
  total: number;
}

/** `POST /v1/exam-prep/mocks/submit` response data: the whole mock, scored together. */
export interface MockScore {
  mockId: string;
  level: number;
  seed: number;
  total: number;
  correct: number;
  unanswered: number;
  /** `round(correct / total * 100)`, an integer 0-100; 0 for an empty mock. */
  scaledScore: number;
  /** The per-part split, in `EXAM_PARTS` order. */
  parts: MockPartScore[];
  results: MockItemResult[];
}

/** No authored items for the requested level or part: the 404 empty state. */
export class ExamPartEmptyError extends Error {
  constructor(
    public readonly level: number,
    public readonly part: ExamPart,
  ) {
    super(`No authored items for HSK ${level} ${part}`);
    this.name = "ExamPartEmptyError";
  }
}

/** The authored pool holds fewer items than the mock needs: the mock is refused, never shortened. */
export class ExamPoolShortError extends ExamPartEmptyError {
  constructor(
    level: number,
    part: ExamPart,
    public readonly available: number,
    public readonly required: number,
  ) {
    super(level, part);
    this.message = `HSK ${level} ${part} has ${available} authored items; ${required} are required`;
    this.name = "ExamPoolShortError";
  }
}

/** The submitted answers do not belong to the assembled mock. */
export class ExamAnswerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExamAnswerError";
  }
}

/** DI tokens (string tokens, `useFactory` wiring). */
export const EXAM_ITEM_SOURCE = "EXAM_ITEM_SOURCE" as const;
export const EXAM_SYLLABUS_SOURCE = "EXAM_SYLLABUS_SOURCE" as const;
export const EXAM_SEED_GENERATOR = "EXAM_SEED_GENERATOR" as const;
export type SeedGenerator = () => number;

/** A completed mock as stored for a registered user (Story 46-5). `score` is the correct count. */
export interface NewExamAttempt {
  userId: string;
  level: number;
  part: ExamPart;
  score: number;
  total: number;
  /** Shared by the part rows of one submit; a whole mock is one sitting. */
  sittingId: string;
  completedAt: Date;
  misses: ExamMiss[];
}

/** A stored attempt (one part of one sitting) as returned by the history route. */
export interface ExamAttemptView {
  id: string;
  level: number;
  part: ExamPart;
  score: number;
  total: number;
  /** `round(score / total * 100)`, an integer 0-100; 0 for an empty mock. */
  scaledScore: number;
  completedAt: string;
  /** Null on a row written before Story 55-5: its sitting and misses were never recorded. */
  sittingId: string | null;
  misses: ExamMiss[] | null;
}

/** One part of a sitting, as the results screen reads it. */
export interface ExamSittingPartView {
  part: ExamPart;
  score: number;
  total: number;
  scaledScore: number;
  /** Null on a row written before Story 55-5. */
  misses: ExamMiss[] | null;
}

/**
 * A past exam: one sitting, shown as a whole mock. `complete` is false for a legacy sitting holding one
 * part; `passed` is null then, because a half-mock has no pass or fail at the mock level.
 */
export interface ExamSittingView {
  /** The sitting id, or the row id of a legacy single-part row. */
  sittingId: string;
  level: number;
  completedAt: string;
  complete: boolean;
  total: number;
  correct: number;
  scaledScore: number;
  passThreshold: number;
  passed: boolean | null;
  /** In `EXAM_PARTS` order. */
  parts: ExamSittingPartView[];
}

/** Write/read port for exam attempts; user-keyed only (no guest rows exist). */
export interface ExamAttemptStore {
  create(attempt: NewExamAttempt): Promise<void>;
  /** Most recent first, at most `take` rows, strictly before `before` when given. */
  listByUser(userId: string, query: { take: number; before?: Date }): Promise<ExamAttemptView[]>;
  /** The rows of one sitting (a sitting id, or a legacy row id), owned by `userId`. */
  listBySitting(userId: string, sittingKey: string): Promise<ExamAttemptView[]>;
}

/** Whether a submit was persisted; a failed write is retryable and never loses the score. */
export interface ExamPersistence {
  saved: boolean;
  retryable: boolean;
}

export const EXAM_ATTEMPT_STORE = "EXAM_ATTEMPT_STORE" as const;
/** Rows read for a prediction: the latest attempts per part. */
export const EXAM_HISTORY_LIMIT = 50;
/** History page size in sittings (whole mocks): default and the largest a client may ask for. */
export const EXAM_HISTORY_PAGE_DEFAULT = 10;
export const EXAM_HISTORY_PAGE_MAX = 20;

/** Scaled score (percent) at or above which a part is predicted `pass`; below it is `not_yet`. */
export const PREDICTION_PASS_THRESHOLD = 60;
/** Most attempts a guest may pass in one prediction request. */
export const MAX_GUEST_ATTEMPTS = 200;

export type PredictionBand = "pass" | "not_yet";

/** An attempt as the prediction reads it: the stored row or a guest's session-local one. */
export interface PredictionAttempt {
  part: ExamPart;
  score: number;
  total: number;
  /** ISO-8601 completion time; the latest per part wins. */
  completedAt: string;
}

/** The latest completed attempt a prediction rests on. */
export interface PredictionBasis {
  score: number;
  total: number;
  completedAt: string;
}

export type PartPrediction =
  | { part: ExamPart; status: "none" }
  | {
      part: ExamPart;
      status: "predicted";
      /** Equals the accuracy percent of the basis attempt (owner default, no model). */
      predictedScore: number;
      band: PredictionBand;
      basedOn: PredictionBasis;
    };

/** `POST /v1/exam-prep/predictions` response data: one entry per exam part. */
export interface ScorePrediction {
  level: number;
  parts: PartPrediction[];
}

/** Where a summary came from: the model, or the deterministic template. */
export type ExamSummarySource = "llm" | "deterministic";

/** The `AI_GATEWAY` surface and `IAIQuota` feature the exam-prep summary is charged to (Epic 34 bucket). */
export const EXAM_SUMMARY_FEATURE = "exam_prep_summary" as const;

/**
 * `POST /v1/exam-prep/summaries` response data. A deterministic summary is a normal result, never an error.
 * `resetAt` is the next UTC midnight and is present only when the user's quota stopped the model.
 */
export interface ExamSummary {
  text: string;
  source: ExamSummarySource;
  quotaExhausted: boolean;
  resetAt: string | null;
}
