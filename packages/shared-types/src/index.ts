/**
 * Shared TypeScript types for Mandarin Learning App
 * Exports common types used across frontend and backend
 */

// Foundations types (Story 18.1)
export interface FoundationProgress {
  sectionId: string;
  completed: boolean;
  completedAt: string | null;
}

/** The closed set of learning tracks (Epic 27 / Story 27-3; consumed by Epic 30). */
export type LearningTrack = "fast_casual" | "standard_hsk";

/** Goal-router objective answers (Epic 30 / Story 30-1, Q1 approved 2026-12-15). */
export type GoalObjective = "certification" | "everyday" | "not_sure";

/** Goal-router target horizon answers (Epic 30 / Story 30-1, Q1/Q2 approved 2026-12-15). */
export type GoalHorizon = "within_3m" | "3_to_6m" | "6_to_12m" | "open";

/** Goal-router handwriting-tolerance answers (Epic 30 / Story 30-1, Q1 approved 2026-12-15). */
export type HandwritingTolerance = "avoid" | "some" | "want";

/**
 * The closed set of goal-router syllabi (Epic 30 / Story 30-1, Q3 approved
 * 2026-12-15; mirrors `GOAL_ROUTER_SYLLABUS_VALUES` in @mandarin/shared-constants).
 * Declared locally to keep shared-types dependency-free.
 */
export type GoalSyllabusPreference = "2025";

/** Raw goal-router answers accepted by `POST /v1/goal-router/decisions`. */
export interface GoalAnswers {
  objective: GoalObjective;
  horizon: GoalHorizon;
  handwriting: HandwritingTolerance;
  syllabusPreference?: GoalSyllabusPreference | null;
}

/** Deterministic decision produced by the shared goal-router matrix. */
export interface GoalDecision {
  track: LearningTrack;
  weeklyStudyHours: number;
  syllabusPreference: GoalSyllabusPreference | null;
  goalObjective: GoalObjective;
}

/** Authoritative server response from `POST /v1/goal-router/decisions`. */
export interface GoalDecisionResponse extends GoalDecision {
  previousTrack: LearningTrack | null;
  changed: boolean;
  historyEntryCreated: boolean;
}

export interface PhaseGate {
  id: string;
  /**
   * The learner's chosen path (Story 27-3 / Prisma `PhaseGate.track`):
   * "fast_casual" | "standard_hsk", or null until the goal router chooses.
   * Optional additive field so existing fixtures stay valid.
   */
  track?: LearningTrack | null;
  /**
   * Epic 30 (Story 30-2, Q4 approved 2026-12-15): goal-router state written in
   * the `LearnerTrackService.setTrack` transaction with source `goal_router`.
   * Optional additive fields so `isPhaseGate` and existing fixtures stay valid.
   */
  weeklyStudyHours?: number | null;
  /** Only "2025" (HSK 3.0) is written by the router today; null unless certification. */
  syllabusPreference?: GoalSyllabusPreference | null;
  goalObjective?: GoalObjective | null;
  goalHorizon?: GoalHorizon | null;
  handwritingTolerance?: HandwritingTolerance | null;
  currentPhase: number;
  phase1Passed: boolean;
  phase2Passed: boolean;
  phase3Passed: boolean;
  phase4Unlocked: boolean;
  /**
   * Epic 29 — server-side tone-gate pass (BM-3 `tone_gate_passed`).
   * Optional additive field so `isPhaseGate` and existing fixtures stay
   * unchanged; guests have no persisted learner row.
   */
  toneGatePassed?: boolean;
  /** ISO timestamp when the tone-gate pass was recorded; null until passed. */
  toneGatePassedAt?: string | null;
  /**
   * Calibrated guest identity (Story 24-7): present only on the session-local
   * guest gate (`createGuestPhaseGate` → `{currentPhase: 1, isGuest: true}`).
   * Additive/optional so `isPhaseGate` and `isGuestPhaseGate` keep working for
   * persisted user gates.
   */
  isGuest?: boolean;
  qualificationScore: number | null;
  placedPhase: number | null;
  phase1Retention: number | null;
  phase2Retention: number | null;
  phase3Retention: number | null;
  gateCriteria: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Checks if a response is a guest-unlocked phase gate (vs a real persisted one).
 * Guest phase gates have `id === "guest-unlocked"` — the calibrated guest
 * identity (Story 24-7) unlocks exactly Phase 1 (`{currentPhase: 1,
 * isGuest: true}`), never all content.
 */
export function isGuestPhaseGate(
  gate: PhaseGate | { id: string },
): gate is PhaseGate & { id: "guest-unlocked" } {
  return gate.id === "guest-unlocked";
}

/**
 * Checks if a value is a valid PhaseGate object (has required fields).
 */
export function isPhaseGate(value: unknown): value is PhaseGate {
  if (!value || typeof value !== "object") return false;
  const g = value as Record<string, unknown>;
  return (
    typeof g.id === "string" &&
    typeof g.currentPhase === "number" &&
    typeof g.phase1Passed === "boolean" &&
    typeof g.phase2Passed === "boolean" &&
    typeof g.phase3Passed === "boolean" &&
    typeof g.phase4Unlocked === "boolean"
  );
}

// Pinyin universalization types (Phase 3)
/** A Hanzi glyph (a single Chinese character string). */
export type HanziGlyph = string;

/**
 * Pinyin syllable → Hanzi glyph map (e.g. "ba" → "八", null = unresolvable).
 * Re-declared here to keep shared-types dependency-free (mirrors the canonical
 * `PinyinCharacterMap` exported from @mandarin/shared-utils).
 */
export type PinyinCharacterMap = Record<string, string | null>;

// TTS types
export interface TTSRequest {
  text: string;
  languageCode?: string;
  voiceName?: string;
}

export interface TTSResponse {
  audioContent: string;
  success: boolean;
  error?: string;
}

// Audio API types (Story 14.6)
export interface WordAudio {
  audioUrl: string;
  audioContent?: string;
  text: string;
  languageCode?: string;
  voiceName?: string;
  /** True when the backend served a pre-synthesized (cached) file; false when just synthesized. */
  cached?: boolean;
}

export interface WordAudioRequest {
  chinese: string;
  voice?: string;
}

export interface WordAudioApiResponse {
  success: boolean;
  data: WordAudio;
  message?: string;
}

export interface TurnAudioRequest {
  wordId: string;
  turnIndex: number;
  text: string;
  voice?: string;
}

export interface TurnAudioResponse {
  audioUrl: string;
}

export interface TurnAudioApiResponse {
  success: boolean;
  data: TurnAudioResponse;
  message?: string;
}

export interface ConversationAudio {
  audioUrl: string;
  conversationId?: string;
  turnIndex?: number;
}

export interface ConversationAudioRequest {
  conversationId: string;
  turnIndex?: number;
  text?: string;
}

// Passage audio wire shapes (Epic 21 — graded readers, D5 promotion)
/** Source indicator for a passage sentence audio URL. */
export type AudioSource = "gcs" | "ondemand" | "failed";

/** Result for a single passage sentence. */
export interface SentenceAudioResult {
  /** Publicly accessible audio URL (empty string if failed). */
  url: string;
  /** How this URL was resolved. */
  source: AudioSource;
}

/** Response body for POST /v1/readers/passages/:id/audio. */
export interface PassageAudioResponse {
  /** Keyed by sentence index (0-based). */
  audioUrls: Record<number, SentenceAudioResult>;
}

// Quiz types (Story 18.6)
export interface QuizAttempt {
  id: string;
  userId: string;
  quizType: string;
  phase?: number;
  totalScore: number;
  maxScore: number;
  passed: boolean;
  metadata?: {
    neutralToneTested: boolean;
    sandhiQuestions: number;
  } | null;
  createdAt: string;
  completedAt: string | null;
}

export interface QuizAttemptAnswer {
  id: string;
  attemptId: string;
  questionIndex: number;
  pinyinInput: string;
  selectedTone: number;
  /**
   * @deprecated Tri-modal field — use `expectedPinyin` (audio-to-pinyin-tone),
   * `correctOptionId` (radical-gate), or `correctGlyph` (ime-simulator). Kept
   * as the WIRE name (DB column unchanged — do not rename).
   */
  correctPinyin: string;
  correctTone: number;
  correct: boolean;
  category: string;
  /** Audio-to-pinyin-tone: expected pinyin string (marks/digits tolerated). */
  expectedPinyin?: string;
  /** Radical-gate: the correct multiple-choice option id. */
  correctOptionId?: string;
  /** IME-simulator: the expected Hanzi glyph. */
  correctGlyph?: string;
  /** Quiz-failure → review hint (Epic 35 / Story 35-1, additive): canonical SRS item type. */
  failedItemType?: string | null;
  /** Quiz-failure → review hint (Epic 35 / Story 35-1, additive): item id. */
  failedItemId?: string | null;
  /**
   * Comprehension question answer mode (Epic 35 / Story 35-1, additive);
   * defaults to `"choice"` when absent.
   */
  answerMode?: "choice" | "typed";
  /** Accepted typed answers for a comprehension question (Epic 35 / Story 35-1, additive). */
  acceptedAnswers?: string[];
}

export interface QuizQuestion {
  id: string;
  audioKey: string;
  /**
   * @deprecated Tri-modal field — use `expectedPinyin` (audio-to-pinyin-tone),
   * `correctOptionId` (radical-gate), or `correctGlyph` (ime-simulator). Kept
   * as the WIRE name (DB column unchanged — do not rename).
   */
  correctPinyin: string;
  correctTone: number;
  category: "pinyin" | "tones" | "pairs" | "rules";
  displayPinyin?: string;
  isSandhiQuestion?: boolean;
  sandhiRule?: string;
  /** Audio-to-pinyin-tone: expected pinyin string (marks/digits tolerated). */
  expectedPinyin?: string;
  /** Radical-gate: the correct multiple-choice option id. */
  correctOptionId?: string;
  /** IME-simulator: the expected Hanzi glyph. */
  correctGlyph?: string;
  /**
   * Comprehension question answer mode (Epic 35 / Story 35-1, additive);
   * defaults to `"choice"` when absent.
   */
  answerMode?: "choice" | "typed";
  /** Accepted typed answers for a comprehension question (Epic 35 / Story 35-1, additive). */
  acceptedAnswers?: string[];
}

export interface CategoryBreakdown {
  pinyin: number;
  tones: number;
  pairs: number;
  rules: number;
}

export interface GateQuizResult {
  totalScore: number;
  maxScore: number;
  passed: boolean;
  accuracy: number;
  categoryBreakdown: CategoryBreakdown;
}

// Quiz & Spaced Repetition types (Epic 15: Learning Retention)
/**
 * Quiz result audit record (Story 15.1)
 */
export interface QuizResult {
  id: string;
  userId: string;
  wordId: string;
  correct: boolean;
  questionType: "multiple_choice" | "type_pinyin" | "type_character";
  timeSpentMs: number | null;
  answeredAt: string; // ISO 8601 datetime
}

/**
 * Study streak tracking (Story 15.1)
 */
export interface StudyStreak {
  id: string;
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string; // ISO 8601 datetime
  freezeCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Record quiz result request payload (Story 15.1)
 */
export interface RecordQuizResultRequest {
  wordId: string;
  correct: boolean;
  questionType: "multiple_choice" | "type_pinyin" | "type_character";
  timeSpentMs?: number;
}

/**
 * Record quiz result response (Story 15.1)
 */
export interface RecordQuizResultResponse {
  nextReviewDate: string; // ISO 8601 datetime
  lapseCount: number;
  isLeech: boolean;
}

// ─── Scoring seam contract (Epic 31 / Story 31-2) ──────────────────────────

/** One client-side F0 observation from the hybrid scoring seam (YIN/WebAudio). */
export interface ToneF0Sample {
  tMs: number;
  hz: number | null;
}

/** Per-syllable tone verdict returned by the server scorer. */
export interface ToneSyllableVerdict {
  index: number;
  tone: 1 | 2 | 3 | 4 | 5;
  verdict: "pass" | "fail";
  label: string;
}

/** Per-drill score verdict — server-computed, never from the client. */
export interface ToneScoreVerdict {
  syllables: ToneSyllableVerdict[];
  summary: string;
}

/** Failing tone-pair identity in a below-threshold gate retry. */
export interface ToneGateFailingPair {
  id: string;
  pairText: string;
  tonePattern: string;
}

/** Server-driven result of one scoring POST (gate and speaking seam). */
export type ToneGateAttemptResponse =
  | { status: "in_progress"; verdict: ToneScoreVerdict; quotaState?: string | null }
  | { status: "passed"; verdict: ToneScoreVerdict; quotaState?: string | null }
  | {
      status: "retry";
      verdict: ToneScoreVerdict;
      failingPairs: ToneGateFailingPair[];
      quotaState?: string | null;
    }
  | {
      status: "self_check";
      nextStep: string;
      verdict?: ToneScoreVerdict | null;
      quotaState?: string | null;
    };

/**
 * ASR guest attempt budget — Epic 31's own contract (3× A1 + 3× A2 daily
 * scoring quota and the 3-scored-attempt gate sub-cap).
 */
export const toneGateAttemptBudget = {
  dailyShadowingTries: 3,
  dailyReadAloudTries: 3,
  maxScoredGateAttempts: 3,
} as const;
export type ToneGateAttemptBudget = typeof toneGateAttemptBudget;

// ─── ActivityEvent taxonomy contract (Epic 32 / Story 32-1) ────────────────

/**
 * The closed 15-member ActivityEvent taxonomy (Epic 32 / Story 32-1).
 * Order matches `docs/epics/epic-32/README.md`; dependency-free (`as const`,
 * no Zod import — the backend writer owns validation).
 */
export const ACTIVITY_EVENT_TYPES = [
  "conversation_started",
  "conversation_turn",
  "topic_coverage",
  "vocab_produced",
  "speaking_session_logged",
  "speaking_zero_output_flagged",
  "account_registered",
  "review_rating",
  "pinyin_reveal_logged",
  "gate_passed",
  "quiz_completed",
  "register_cta_shown",
  "track_selected",
  "reader_tokens_opened",
  "typing_candidate_wrong",
  "listening_practice_completed",
] as const;

export type ActivityEventType = (typeof ACTIVITY_EVENT_TYPES)[number];

/**
 * Named handles for the taxonomy-only members that telemetry reads by name (Epic 47 compliance and
 * guardrail metrics). Consumers import these from `@mandarin/shared-types`, never the activity module.
 */
export const TAXONOMY_ONLY_EVENT_NAME = {
  speakingSessionLogged: "speaking_session_logged",
  speakingZeroOutputFlagged: "speaking_zero_output_flagged",
  pinyinRevealLogged: "pinyin_reveal_logged",
} as const satisfies Record<string, ActivityEventType>;

/** Fields accepted on every ActivityEvent payload (T18 amendment). */
export interface ActivityEventPayloadBase {
  experimentId?: string | null;
  variant?: string | null;
}

/** P6 conversation opened for a session. */
export interface ConversationStartedPayload extends ActivityEventPayloadBase {
  sessionId: string;
}

/** One P6 conversation turn with T20 leg-1 capture tags (no transcript text). */
export interface ConversationTurnPayload extends ActivityEventPayloadBase {
  sessionId: string;
  turnIndex: number;
  lowConfidence: boolean;
  redirect: boolean;
}

/** A P6 conversation topic was covered. */
export interface TopicCoveragePayload extends ActivityEventPayloadBase {
  topicId: string;
}

/** A vocabulary item was produced in conversation. */
export interface VocabProducedPayload extends ActivityEventPayloadBase {
  vocabId: string;
}

/** Guardrail pair — speaking session logged (minutes 0–1440). */
export interface SpeakingSessionLoggedPayload extends ActivityEventPayloadBase {
  minutes: number;
  promptId?: string;
}

/** Guardrail pair — consecutive weeks with zero speaking output (int ≥ 1). */
export interface SpeakingZeroOutputFlaggedPayload extends ActivityEventPayloadBase {
  consecutiveZeroWeeks: number;
}

/**
 * Account registered (OI-6). Payload is base-only: the registration timestamp
 * is the record's server `createdAt`, never a payload field.
 */
export type AccountRegisteredPayload = ActivityEventPayloadBase;

/** SRS review rating recorded after the SrsCardState write commits. */
export interface ReviewRatingPayload extends ActivityEventPayloadBase {
  itemType: string;
  itemId: string;
  rating: string;
  skillDimension?: string | null;
  source?: string;
  responseMs?: number;
}

/** Pinyin reveal logged (Epic 40). */
export interface PinyinRevealLoggedPayload extends ActivityEventPayloadBase {
  surface: string;
  itemId: string;
}

/** Tone gate passed (registered accounts only). */
export interface GatePassedPayload extends ActivityEventPayloadBase {
  attemptNumber: number;
  correctPairs: number;
  totalPairs: number;
}

/** Quiz attempt completed. */
export interface QuizCompletedPayload extends ActivityEventPayloadBase {
  quizType: string;
  passed: boolean;
  totalScore: number;
  maxScore: number;
  accuracy: number;
  responseMs?: number;
}

/** Register CTA shown (OI-6 member — no route exists in Epic 32). */
export interface RegisterCtaShownPayload extends ActivityEventPayloadBase {
  surface: string;
}

/** Learning track selected via the goal router. */
export interface TrackSelectedPayload extends ActivityEventPayloadBase {
  track: LearningTrack;
  previousTrack: LearningTrack | null;
  changed: boolean;
  source: string;
}

/** A signed-in learner opened a reader passage (Story 40-5: dependency-ratio denominator). */
export interface ReaderTokensOpenedPayload extends ActivityEventPayloadBase {
  passageId: string;
  tokenCount: number;
}

/** A finished listening practice (Epic 53 / Story 53-1). It carries no fields beyond the base. */
export type ListeningPracticeCompletedPayload = ActivityEventPayloadBase;

/** A wrong Pinyin-IME candidate (Story 40-5: homophone clusters). The candidate is not stored. */
export interface TypingCandidateWrongPayload extends ActivityEventPayloadBase {
  itemId: string;
  syllable: string;
}

/** Closed discriminated union of every ActivityEvent input (all 15 members). */
export type ActivityEventInput =
  | { type: "conversation_started"; payload: ConversationStartedPayload }
  | { type: "conversation_turn"; payload: ConversationTurnPayload }
  | { type: "topic_coverage"; payload: TopicCoveragePayload }
  | { type: "vocab_produced"; payload: VocabProducedPayload }
  | { type: "speaking_session_logged"; payload: SpeakingSessionLoggedPayload }
  | { type: "speaking_zero_output_flagged"; payload: SpeakingZeroOutputFlaggedPayload }
  | { type: "account_registered"; payload: AccountRegisteredPayload }
  | { type: "review_rating"; payload: ReviewRatingPayload }
  | { type: "pinyin_reveal_logged"; payload: PinyinRevealLoggedPayload }
  | { type: "gate_passed"; payload: GatePassedPayload }
  | { type: "quiz_completed"; payload: QuizCompletedPayload }
  | { type: "register_cta_shown"; payload: RegisterCtaShownPayload }
  | { type: "track_selected"; payload: TrackSelectedPayload }
  | { type: "reader_tokens_opened"; payload: ReaderTokensOpenedPayload }
  | { type: "typing_candidate_wrong"; payload: TypingCandidateWrongPayload }
  | { type: "listening_practice_completed"; payload: ListeningPracticeCompletedPayload };

/** Persisted ActivityEvent row as read by consumers (server-time anchored). */
export type ActivityEventRecord = ActivityEventInput & {
  id: string;
  userId: string;
  createdAt: string;
};

// ─── AI quota contract (Epic 34 / Story 34-1) ───────────────────────────────

/**
 * The closed set of AI surfaces (Epic 34 / Story 34-1). Dependency-free
 * (`as const`, no Zod import — the backend owns validation). `asr` is a log
 * surface only: its guest attempt budget is Epic 31's `toneGateAttemptBudget`.
 */
export const AI_FEATURES = [
  "mnemonics",
  "quiz_feedback",
  "passage",
  "made_for_you",
  "explain",
  "conversation",
  "exam_prep_summary",
  "tts",
  "asr",
  "daily_plan_summary",
  "c17_judge",
] as const;
export type AIFeature = (typeof AI_FEATURES)[number];

/** The ratified quota table + OI-5 planning defaults (S-10). */
export const AI_QUOTA_DEFAULTS = {
  guestAiGenerationBucketPerDay: 5,
  guestFeaturePerDay: {
    mnemonics: 5,
    quiz_feedback: 3,
    passage: 1,
    made_for_you: 1,
    explain: 5,
  },
  guestConversationSessionsPerDay: 1,
  guestConversationTurnsPerDay: 5,
  guestTtsGeneratedPerDay: 2,
  userDailyInputTokens: 100_000,
  userDailyOutputTokens: 50_000,
  guestDailyBreakerUsd: 0.5,
  guestSpendAlertPct: 80,
  featureSpendSpikeMultiplier: 2,
} as const;
export type AIQuotaDefaults = typeof AI_QUOTA_DEFAULTS;

export type QuotaDecisionReason =
  | "ok"
  | "guest_quota_exhausted"
  | "user_budget_exhausted"
  | "tts_quota_exhausted"
  | "conversation_quota_exhausted"
  | "breaker_cache_only";

export interface AIQuotaConsumeRequest {
  feature: AIFeature;
  userId?: string | null; // registered user id
  guestKey?: string | null; // server-derived hash — never a raw device id
  idempotencyKey?: string | null; // caller's Idempotency-Key → charge once on retry
  sessionId?: string | null; // conversation: the session this turn belongs to
  units?: number; // default 1 (turns for conversation)
}

export interface AIQuotaDecision {
  allowed: boolean;
  reason: QuotaDecisionReason;
  feature: AIFeature;
  limit: number | null; // cap applied (null for token budgets → see remaining)
  remaining: number | null;
  resetAt: string; // ISO instant of the next UTC-midnight rollover
  retryAfterSeconds?: number; // present when allowed === false
  replayed?: boolean; // true when the idempotency memo answered
}

export interface AIQuotaState {
  feature: AIFeature;
  used: { calls: number | null; inputTokens: number | null; outputTokens: number | null };
  limits: { calls: number | null; inputTokens: number | null; outputTokens: number | null };
  breaker: { active: boolean; until: string | null };
}

export interface IAIQuota {
  consume(request: AIQuotaConsumeRequest): Promise<AIQuotaDecision>;
  state(
    query: Pick<AIQuotaConsumeRequest, "feature" | "userId" | "guestKey">,
  ): Promise<AIQuotaState>;
}

// ─── Standard HSK loop seam contracts (Epic 35 / Story 35-1) ─────────────────

/** The closed set of SRS skill dimensions (mirrors `SKILL_DIMENSIONS`). */
export type SkillDimension =
  "audio_spoken" | "digital_recognition" | "handwriting" | "grammar_usage";

/** The three study skill-mode bands (mirrors `STUDY_SKILL_MODES`). */
export type StudySkillMode = "listening_speaking" | "reading_recognition" | "writing";

export interface LoopPreviewBand {
  skillMode: StudySkillMode;
  min: number;
  max: number;
}

export interface LoopPreviewItem {
  itemType: string;
  itemId: string;
  front: string;
  back: string;
  skillDimension: SkillDimension | null;
  hskLevel: number | null;
}

export interface LoopPreview {
  track: LearningTrack;
  title: string;
  summary: string;
  composition: LoopPreviewBand[];
  sampleItems: LoopPreviewItem[];
}

export interface LoopPreviewResponse {
  standardHsk: LoopPreview | null;
  fastCasual: LoopPreview | null;
}

export interface LoopPreviewProvider {
  readonly track: LearningTrack;
  getPreview(): Promise<LoopPreview | null>;
}

export interface LoopPreviewProviderMap {
  standardHsk: LoopPreviewProvider | null;
  fastCasual: LoopPreviewProvider | null;
}

export type StudyQueueItemKind =
  | "word_recognition"
  | "word_production"
  | "audio_intro"
  | "chunk_frame"
  | "grammar_pattern"
  | "writing_subset_character"
  | "radical_char";

export interface FormulaicChunkFrame {
  frame: string;
  pinyin: string;
  gloss: string;
}

export interface StudyQueueItem {
  /** `${itemType}:${itemId}` (or `:${skillDimension}` when dimensioned). */
  key: string;
  /** `SRS_ITEM_TYPES` member | `"character"` | `"grammar"`. */
  itemType: string;
  itemId: string;
  skillDimension: SkillDimension | null;
  skillMode: StudySkillMode;
  kind: StudyQueueItemKind;
  hskLevel: number | null;
  front: string;
  back: string;
  pinyin?: string | null;
  meaning?: string | null;
  chunkFrame?: FormulaicChunkFrame;
  interleaveGroup?: string | null;
  /** Fast Casual only (Epic 38): per-item response window in ms. */
  responseWindowMs?: number;
  /** Fast Casual only (Epic 38): whether the audio may be replayed. */
  replayAllowed?: boolean;
}

export interface StudyQueueBlock {
  skillMode: StudySkillMode;
  lane: "review" | "quiz";
  items: StudyQueueItem[];
}

export interface StudyQueueBand {
  skillMode: StudySkillMode;
  count: number;
  ratio: number;
  inBounds: boolean;
}

export interface StudyQueueResponse {
  activeTrack: LearningTrack | null;
  skillWeights: Record<StudySkillMode, { min: number; max: number }>;
  bands: StudyQueueBand[];
  blocks: StudyQueueBlock[];
  degraded: boolean;
}

// Story 36-1: handwriting rate request (contract only)
export interface HandwritingRateRequest {
  itemType: "character" | "word";
  itemId: string;
  mode: "guided_trace" | "clean_recall";
  self_grade: "needs_practice" | "got_it";
}

// Epic 37 / Story 37-1: speaking guardrail contracts (camelCase JSON)
export type SpeakingSessionType = "prompt" | "external";

export interface SpeakingTutorLink {
  id: string;
  label: string;
  url: string;
}

export interface SpeakingStatus {
  isoWeekKey: string;
  weekMinutes: number;
  targetMinutes: number;
  consecutiveZeroWeeks: number;
  guardrailActive: boolean;
  belowPace: boolean;
  paceMinutes: number;
  tutorLinks: SpeakingTutorLink[];
}

export interface SpeakingLogRequest {
  clientLogId: string;
  sessionType: SpeakingSessionType;
  durationMinutes: number;
  completedAt: string;
}

export interface SpeakingLogResponse {
  id: string;
  clientLogId: string;
  sessionType: SpeakingSessionType;
  durationMinutes: number;
  completedAt: string;
  isoWeekKey: string;
  replayed: boolean;
}

export interface SpeakingTargetRequest {
  targetMinutes: number;
}

// Epic 56 / Story 56-2: per-word heard/said marks (`POST /v1/speaking/words`)
export type SpeakingWordAction = "heard" | "said";

export interface SpeakingWordsRequest {
  promptId: string;
  action: SpeakingWordAction;
}

export interface SpeakingWordsResponse {
  promptId: string;
  action: SpeakingWordAction;
  /** The prompt's words that are now marked; ids missing from the database are left out. */
  wordIds: string[];
}

/** Readiness diagnostic of the pivot status (Epic 40 / Story 40-5). Diagnostic, never a score. */
export interface PivotReadiness {
  /** Trailing-7-day reveal taps / reader tokens opened; `null` when the denominator is 0. */
  dependencyRatio: number | null;
  /** Trailing-7-day wrong IME candidates grouped by Pinyin syllable, counted as clusters. */
  homophoneClusters: number;
}

/**
 * Response body of `GET /v1/progression/pivot-status` (Epic 40 / Story 40-5).
 * `pivoted` is `eligible && acknowledged`: the status means "effective now". `eligible` is the
 * predicate alone (track and mastered count); `acknowledged` is the learner's preview acknowledgment
 * (Epic 40 / Story 40-6).
 */
export interface PivotStatusResponse {
  pivoted: boolean;
  eligible: boolean;
  acknowledged: boolean;
  track: LearningTrack | null;
  masteredSpoken: number;
  threshold: number;
  readiness: PivotReadiness;
}

// API Response types (Story 14.2a - Enhanced)
export * from "./api.ts";

// Epic 44 generated-content shapes (Story 44-02)
export * from "./assistant-content.ts";
export * from "./progress.ts";

// Epic 47 KPI report contract (Story 47-9): GET /v1/admin/telemetry/kpis
export * from "./telemetry-kpi.ts";

// ─── Assistant Explain contract (Epic 42 / Story 42-5, D10) ─────────────────

/** Body of `POST /v1/assistant/explain`. */
export interface ExplainRequest {
  contentId: string;
  kind: string;
  level: number;
}

/** Where an explain body was served from. `db` is shared content, not the cache. */
export type ExplainSource = "curated" | "cache" | "db" | "generated";

/**
 * Outcome status of an explain call, returned with HTTP 200. `quota_exhausted` is a structured
 * refusal (no generation ran, nothing was consumed), not an HTTP error.
 */
export type ExplainStatus = "ok" | "candidates" | "empty" | "quota_exhausted";

/** Retrieval match tier for an explain candidate (mirrors the retrieval seam, kept structural here per D10). */
export type ExplainCandidateMatchedBy = "content_id" | "glyph" | "pinyin" | "fuzzy_nfkc" | "bm25";

/** A low-confidence candidate the learner can choose from. */
export interface ExplainCandidate {
  contentId: string;
  kind: string;
  score: number;
  matchedBy: ExplainCandidateMatchedBy;
}

/** Response of `POST /v1/assistant/explain`. */
export interface ExplainResponse {
  status: ExplainStatus;
  source?: ExplainSource;
  body?: string;
  truncated?: boolean;
  candidates?: ExplainCandidate[];
  explainId?: string;
}

/** Body of `POST /v1/assistant/feedback` (authenticated only, D4). `note` is optional. */
export interface FeedbackRequest {
  explainId: string;
  note?: string;
}

/** Response of `POST /v1/assistant/feedback`. */
export interface FeedbackResponse {
  accepted: true;
}
