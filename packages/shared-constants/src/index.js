/**
 * Shared constants for Mandarin Learning App
 * JavaScript version for Node.js backend
 */

// Route Patterns - Backend usage (Express route patterns without /api prefix)
export const ROUTE_PATTERNS = {
  health: "/v1/health",
  live: "/v1/live",
  ready: "/v1/ready",
  metrics: "/v1/metrics",
  clientErrors: "/v1/client-errors",
  aiCost: "/v1/ai/cost",
  ttsAudio: "/v1/tts",
  quizFeedback: "/v1/quiz/feedback",
  authRegister: "/v1/auth/register",
  authLogin: "/v1/auth/login",
  authRefresh: "/v1/auth/refresh",
  authLogout: "/v1/auth/logout",
  authMe: "/v1/auth/me",
  progressionFoundationProgress: "/v1/progression/foundation-progress",
  progressionFoundationProgressSection: (sectionId) =>
    `/v1/progression/foundation-progress/${sectionId}`,
  progressionPhaseGate: "/v1/progression/phase-gate",
  progressionGates: "/v1/progression/gates",
  progressionPivotStatus: "/v1/progression/pivot-status",
  progressionPivotPreviewAcknowledge: "/v1/progression/pivot-preview/acknowledge",
  progressionRadicalProgress: "/v1/progression/radical-progress",
  progressionRadicalProgressById: (radicalId) => `/v1/progression/radical-progress/${radicalId}`,
  quizAttempts: "/v1/quiz/attempts",
  quizAttemptAnswer: (id) => `/v1/quiz/attempts/${id}/answers`,
  quizAttemptComplete: (id) => `/v1/quiz/attempts/${id}/complete`,
  reviewItems: "/v1/review/items",
  reviewResult: "/v1/review/result",
  reviewDueCount: "/v1/review/due-count",
  studyQueue: "/v1/study/queue",
  radicals: "/v1/radicals",
  radicalsById: (radicalId) => `/v1/radicals/${radicalId}`,
  radicalsByCharacter: (glyph) => `/v1/radicals/character/${glyph}`,
  radicalsCharacters: (radicalId) => `/v1/radicals/${radicalId}/characters`,
  foundationsPinyinTones: "/v1/foundations/data/pinyin-tones",
  foundationsPinyinCharacterMap: "/v1/foundations/data/pinyin-character-map",
  foundationsStrokes: "/v1/foundations/data/strokes",
  toneGateDrills: "/v1/tone-gate/drills",
  toneGateStatus: "/v1/tone-gate/status",
  toneGateAttempts: "/v1/tone-gate/attempts",
  speakingAttempts: "/v1/speaking/attempts",
  speakingStatus: "/v1/speaking/status",
  speakingLog: "/v1/speaking/log",
  speakingTarget: "/v1/speaking/target",
  speakingWords: "/v1/speaking/words",
  goalRouterDecisions: "/v1/goal-router/decisions",
  goalRouterPreview: "/v1/goal-router/preview",
  examPrepMockStart: "/v1/exam-prep/mocks/start",
  examPrepMockSubmit: "/v1/exam-prep/mocks/submit",
  examPrepAttempts: "/v1/exam-prep/attempts",
  examPrepAttempt: "/v1/exam-prep/attempts/:sittingId",
  examPrepPredictions: "/v1/exam-prep/predictions",
  examPrepSummaries: "/v1/exam-prep/summaries",
  adminTelemetryKpis: "/v1/admin/telemetry/kpis",
  adminFlagToggle: "/v1/admin/flags/:flagKey",
  adminCurriculumWordHskLevel: "/v1/admin/curriculum/words/:wordId/hsk-level",
  adminCurriculumCharacterHskLevel: "/v1/admin/curriculum/characters/:characterId/hsk-level",
  adminCarryoverWeight: "/v1/admin/carryover/weight",
  bridgeConfirm: "/v1/bridge/confirm",
  bridgeCarryover: "/v1/bridge/carryover",
  bridgeQueue: "/v1/bridge/queue",
  bridgeItemComplete: "/v1/bridge/items/:bridge_item_id/complete",
  studyHandwritingRate: "/v1/study/handwriting/rate",
  studyTypingVerify: "/v1/study/typing/verify",
  charactersByGlyph: (glyph) => `/v1/characters/${glyph}`,
  wordsByGlyph: (glyph) => `/v1/words/${glyph}`,
  wordsMeasureWords: (wordId) => `/v1/words/${wordId}/measure-words`,
  mnemonics: "/v1/mnemonics",
  mnemonicsByChar: (glyph) => `/v1/mnemonics/${glyph}`,
  quizConfig: "/v1/quiz/config",
  quizQuestions: "/v1/quiz/questions",
  quizSandhiDrill: "/v1/quiz/sandhi-drill/questions",
  readersPassages: "/v1/readers/passages",
  readersPassageById: (id) => `/v1/readers/passages/${id}`,
  readersGenerate: "/v1/readers/generate",
  readersPassageAudioById: (id) => `/v1/readers/passages/${id}/audio`,
  readersSessionByPassageId: (id) => `/v1/readers/sessions/${id}`,
  readersSessionCompleteByPassageId: (id) => `/v1/readers/sessions/${id}/complete`,
  readersBookmarks: "/v1/readers/bookmarks",
  readersBookmarkByPassageId: (id) => `/v1/readers/bookmarks/by-passage/${id}`,
  readersWordByGlyph: (glyph) => `/v1/readers/words/${glyph}`,
  readersWordSave: (wordId) => `/v1/readers/words/${wordId}/save`,
  readersWordReveal: (wordId) => `/v1/readers/words/${wordId}/reveal`,
  readersRecommendations: "/v1/readers/recommendations",
  phoneticClusters: "/v1/phonetic-clusters",
  phoneticClustersById: (id) => `/v1/phonetic-clusters/${id}`,
  charactersPhonetic: (glyph) => `/v1/characters/${glyph}/phonetic`,
  charactersHomophones: (glyph) => `/v1/characters/${glyph}/homophones`,
  charactersDecomposition: (glyph) => `/v1/characters/${glyph}/decomposition`,
  charactersSearch: "/v1/characters/search",
  charactersFrequency: "/v1/characters/frequency",
  radicalsCharacters: (radicalId) => `/v1/radicals/${radicalId}/characters`,
  pinyinSearch: "/v1/pinyin/search",
  grammarPatterns: "/v1/grammar/patterns",
  grammarPatternById: (id) => `/v1/grammar/patterns/${id}`,
  chengyuIdioms: "/v1/chengyu/idioms",
  chengyuIdiomById: (id) => `/v1/chengyu/idioms/${id}`,
  assistantExplain: "/v1/assistant/explain",
  assistantFeedback: "/v1/assistant/feedback",
  assistantGenerateContent: "/v1/assistant/generate/content",
  assistantDailyPlan: "/v1/assistant/daily-plan",
  assistantDailyStepList: "/v1/assistant/daily-steps",
  assistantNudgePreference: "/v1/assistant/nudge-preference",
  assistantTurns: "/v1/assistant/turns",
  assistantTurnEvents: (turnId) => `/v1/assistant/turns/${turnId}/events`,
  preferencesScript: "/v1/preferences/script",
  preferencesFocus: "/v1/preferences/focus",
  preferencesFirstRun: "/v1/preferences/first-run",
  hskGoal: "/v1/hsk/goal",
  quickTestQuestions: "/v1/quick-test/questions",
  quickTestSubmit: "/v1/quick-test/submit",
  quickTestUndo: "/v1/quick-test/undo",
  quickTestLast: "/v1/quick-test/last",
  progressLevelTotals: "/v1/progress/level-totals",
  sessionRun: "/v1/session/run",
};

// HSK Levels
export const HSK_LEVELS = [1, 2, 3, 4, 5, 6];

// Language Codes
export const LANGUAGE_CODES = {
  CHINESE: "zh-CN",
  ENGLISH: "en-US",
};

// Foundations
export { FOUNDATION_SECTIONS, FOUNDATION_SECTION_LABELS } from "./foundations.js";

// Voice Configuration
export const TTS_VOICES = {
  "zh-CN": {
    FEMALE: "zh-CN-Wavenet-A",
    MALE: "zh-CN-Wavenet-B",
  },
  "en-US": {
    FEMALE: "en-US-Wavenet-F",
    MALE: "en-US-Wavenet-D",
  },
};

/**
 * Creates a guest phase gate response — returned when no user is authenticated.
 * Calibrated guest identity (Story 24-7): guests unlock exactly Phase 1 (the
 * Blueprint) — never all content. `isGuest` marks the session-local guest
 * identity; `id: "guest-unlocked"` keeps the `isGuestPhaseGate` sentinel
 * working (`packages/shared-types`).
 */
export function createGuestPhaseGate() {
  const now = new Date().toISOString();
  return {
    id: "guest-unlocked",
    currentPhase: 1,
    phase1Passed: false,
    phase2Passed: false,
    phase3Passed: false,
    phase4Unlocked: false,
    isGuest: true,
    qualificationScore: null,
    placedPhase: null,
    phase1Retention: null,
    phase2Retention: null,
    phase3Retention: null,
    gateCriteria: null,
    createdAt: now,
    updatedAt: now,
  };
}

// Confidence Levels
export const CONFIDENCE_LEVELS = {
  NEW: 0,
  LEARNING: 1,
  FAMILIAR: 2,
  KNOWN: 3,
  MASTERED: 4,
};

// Review Intervals (in days)
export const REVIEW_INTERVALS = {
  [CONFIDENCE_LEVELS.NEW]: 0,
  [CONFIDENCE_LEVELS.LEARNING]: 1,
  [CONFIDENCE_LEVELS.FAMILIAR]: 3,
  [CONFIDENCE_LEVELS.KNOWN]: 7,
  [CONFIDENCE_LEVELS.MASTERED]: 14,
};

// Pagination
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
};

// Cache TTL (in seconds)
export const CACHE_TTL = {
  VOCABULARY: 3600, // 1 hour
  USER_PROGRESS: 300, // 5 minutes
  TTS_AUDIO: 86400, // 24 hours
};

// Error Messages
export const ERROR_MESSAGES = {
  UNAUTHORIZED: "Unauthorized access",
  NOT_FOUND: "Resource not found",
  VALIDATION_ERROR: "Validation error",
  SERVER_ERROR: "Internal server error",
  TTS_ERROR: "Text-to-speech service error",
  CONVERSATION_ERROR: "Conversation service error",
  TONE_GATE_REQUIRED: "Failed to access gated study queue",
  SPEECH_API_LATENCY_EXCEEDED: "Failed to score the take within the latency budget",
  SCORER_UNAVAILABLE: "Failed to score the take",
  QUOTA_EXHAUSTED: "Daily AI quota reached",
  AI_CACHE_ONLY: "Guest AI generation is paused for today",
  HANDWRITING_SUPPRESSED: "Failed to rate handwriting while handwriting is suppressed",
  INVALID_SYLLABUS_OR_SUBSET: "Failed to rate handwriting for an invalid syllabus or subset",
  BRIDGE_NOT_FAST_CASUAL: "Failed to confirm bridge transition",
  BRIDGE_TIER_LOCKED: "Failed to complete bridge item",
};

// HTTP status per handwriting rate error code (Epic 36 / Story 36-1)
export const HANDWRITING_ERROR_STATUS = Object.freeze({
  HANDWRITING_SUPPRESSED: 403,
  INVALID_SYLLABUS_OR_SUBSET: 422,
});

// HTTP status per path-switch bridge error code (Epic 41 / Story 41-4, 41-5)
export const BRIDGE_ERROR_STATUS = Object.freeze({
  BRIDGE_NOT_FAST_CASUAL: 409,
  BRIDGE_TIER_LOCKED: 409,
});

// HSK counts and the syllabus flag (Epic 27 / Story 27.5)
export {
  HSK_SYLLABUSES,
  DEFAULT_HSK_SYLLABUS,
  HSK_COUNTS,
  getCumulativeWordCount,
  getCumulativeCharCount,
  getCumulativeWritingCharCount,
  getNewWordCount,
  getNewCharCount,
  getNewWritingCharCount,
} from "./hsk-word-counts.js";

// SRS skill dimensions (Epic 27)
export {
  SKILL_DIMENSIONS,
  SKILL_DIMENSION_VALUES,
  SRS_ITEM_TYPES,
  isSkillDimension,
} from "./srs.js";

// Review item-type aliases (Epic 35 / Story 35-1)
export { REVIEW_ITEM_TYPE_ALIASES, normalizeReviewItemType } from "./srs.js";

// Mastery seam contract (Epic 35 / Story 35-1)
export { MASTERY_THRESHOLDS, isMastered, getStudiedSet } from "./mastery.js";

// Study band contract (Epic 35 / Story 35-1)
export {
  STUDY_SKILL_MODES,
  STUDY_SKILL_MODE_VALUES,
  STUDY_BAND_BOUNDS,
  FAST_CASUAL_BAND_BOUNDS,
  FAST_CASUAL_POST_PIVOT_BAND_BOUNDS,
  FAST_CASUAL_RESPONSE_WINDOW_MS,
} from "./study.js";

// Learning tracks (Epic 27)
export {
  LEARNING_TRACKS,
  LEARNING_TRACK_VALUES,
  TRACK_SOURCES,
  TRACK_SOURCE_VALUES,
  isLearningTrack,
} from "./learning-tracks.js";

// Goal-based router decision matrix (Epic 30 / Story 30-1)
export {
  GOAL_OBJECTIVES,
  GOAL_OBJECTIVE_VALUES,
  GOAL_HORIZONS,
  GOAL_HORIZON_VALUES,
  HANDWRITING_TOLERANCES,
  HANDWRITING_TOLERANCE_VALUES,
  GOAL_STUDY_HOURS,
  GOAL_ROUTER_SYLLABUSES,
  GOAL_ROUTER_SYLLABUS_VALUES,
  DEFAULT_GOAL_ROUTER_SYLLABUS,
  isGoalObjective,
  isGoalHorizon,
  isHandwritingTolerance,
  isGoalSyllabus,
  validateGoalAnswers,
  decideGoal,
} from "./goal-router.js";

// Speaking guardrail seam contract (Epic 37 / Story 37-1)
export {
  SPEAKING_TARGET_FLOOR_MINUTES,
  SPEAKING_PROMPT_MINUTES,
  SPEAKING_TARGET_MAX_MINUTES,
  SPEAKING_SESSION_TYPES,
  SPEAKING_PHRASE_PROMPTS,
  SPEAKING_PROMPTS,
  SPEAKING_TUTOR_LINKS,
  isoWeekKey,
} from "./speaking-guardrail.js";
