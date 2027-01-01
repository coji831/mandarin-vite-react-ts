/**
 * TypeScript definitions for shared constants
 * Provides IDE autocomplete for JavaScript exports
 */

// Route Patterns
export declare const ROUTE_PATTERNS: {
  readonly health: string;
  readonly live: string;
  readonly ready: string;
  readonly metrics: string;
  readonly clientErrors: string;
  readonly aiCost: string;
  readonly ttsAudio: string;
  readonly quizFeedback: string;
  readonly authRegister: string;
  readonly authLogin: string;
  readonly authRefresh: string;
  readonly authLogout: string;
  readonly authMe: string;
  readonly progressionFoundationProgress: string;
  readonly progressionFoundationProgressSection: (sectionId: string) => string;
  readonly progressionPhaseGate: string;
  readonly progressionGates: string;
  readonly progressionPivotStatus: string;
  readonly progressionPivotPreviewAcknowledge: string;
  readonly progressionRadicalProgress: string;
  readonly progressionRadicalProgressById: (radicalId: string) => string;
  readonly quizAttempts: string;
  readonly quizAttemptAnswer: (id: string) => string;
  readonly quizAttemptComplete: (id: string) => string;
  readonly reviewItems: string;
  readonly reviewResult: string;
  readonly reviewDueCount: string;
  readonly studyQueue: string;
  readonly bridgeConfirm: string;
  readonly bridgeCarryover: string;
  readonly bridgeQueue: string;
  readonly bridgeItemComplete: string;
  readonly radicals: string;
  readonly radicalsById: (radicalId: string) => string;
  readonly radicalsByCharacter: (glyph: string) => string;
  readonly radicalsCharacters: (radicalId: string) => string;
  readonly foundationsPinyinTones: string;
  readonly foundationsPinyinCharacterMap: string;
  readonly foundationsStrokes: string;
  readonly toneGateDrills: string;
  readonly toneGateStatus: string;
  readonly toneGateAttempts: string;
  readonly speakingAttempts: string;
  readonly speakingStatus: string;
  readonly speakingLog: string;
  readonly speakingTarget: string;
  readonly speakingWords: string;
  readonly goalRouterDecisions: string;
  readonly goalRouterPreview: string;
  readonly examPrepMockStart: string;
  readonly examPrepMockSubmit: string;
  readonly examPrepAttempts: string;
  readonly examPrepAttempt: string;
  readonly examPrepPredictions: string;
  readonly examPrepSummaries: string;
  readonly adminTelemetryKpis: string;
  readonly adminFlagToggle: string;
  readonly adminCurriculumWordHskLevel: string;
  readonly adminCurriculumCharacterHskLevel: string;
  readonly adminCarryoverWeight: string;
  readonly studyHandwritingRate: string;
  readonly studyTypingVerify: string;
  readonly charactersByGlyph: (glyph: string) => string;
  readonly wordsByGlyph: (glyph: string) => string;
  readonly wordsMeasureWords: (wordId: string) => string;
  readonly mnemonics: string;
  readonly mnemonicsByChar: (glyph: string) => string;
  readonly quizConfig: string;
  readonly quizQuestions: string;
  readonly quizSandhiDrill: string;
  readonly readersPassages: string;
  readonly readersPassageById: (id: string) => string;
  readonly readersGenerate: string;
  readonly readersPassageAudioById: (id: string) => string;
  readonly readersSessionByPassageId: (id: string) => string;
  readonly readersSessionCompleteByPassageId: (id: string) => string;
  readonly readersBookmarks: string;
  readonly readersBookmarkByPassageId: (id: string) => string;
  readonly readersWordByGlyph: (glyph: string) => string;
  readonly readersWordSave: (wordId: string) => string;
  readonly readersWordReveal: (wordId: string) => string;
  readonly readersRecommendations: string;
  readonly phoneticClusters: string;
  readonly phoneticClustersById: (id: string) => string;
  readonly charactersPhonetic: (glyph: string) => string;
  readonly charactersHomophones: (glyph: string) => string;
  readonly charactersDecomposition: (glyph: string) => string;
  readonly charactersSearch: string;
  readonly charactersFrequency: string;
  readonly radicalsCharacters: (radicalId: string) => string;
  readonly pinyinSearch: string;
  readonly grammarPatterns: string;
  readonly grammarPatternById: (id: string) => string;
  readonly chengyuIdioms: string;
  readonly chengyuIdiomById: (id: string) => string;
  readonly assistantExplain: string;
  readonly assistantFeedback: string;
  readonly assistantGenerateContent: string;
  readonly assistantDailyPlan: string;
  readonly assistantDailyStepList: string;
  readonly assistantNudgePreference: string;
  readonly assistantTurns: string;
  readonly assistantTurnEvents: (turnId: string) => string;
  readonly preferencesScript: string;
  readonly preferencesFocus: string;
  readonly preferencesFirstRun: string;
  readonly sessionRun: string;
  readonly hskGoal: string;
  readonly quickTestQuestions: string;
  readonly quickTestSubmit: string;
  readonly quickTestUndo: string;
  readonly quickTestLast: string;
  readonly progressLevelTotals: string;
};

// HSK Levels
export declare const HSK_LEVELS: readonly number[];

// Language Codes
export declare const LANGUAGE_CODES: {
  readonly CHINESE: string;
  readonly ENGLISH: string;
};

// Foundations
export declare const FOUNDATION_SECTIONS: readonly ["pinyin", "tones", "strokes", "animations"];
export type FoundationSectionId = (typeof FOUNDATION_SECTIONS)[number];
export declare const FOUNDATION_SECTION_LABELS: Record<FoundationSectionId, string>;

// Voice Configuration
export declare const TTS_VOICES: {
  readonly [key: string]: {
    readonly FEMALE: string;
    readonly MALE: string;
  };
};

/**
 * Creates a guest phase gate response — returned when no user is authenticated.
 * Calibrated guest identity (Story 24-7): guests unlock exactly Phase 1 (the
 * Blueprint) — never all content. `isGuest` marks the session-local guest
 * identity; `id: "guest-unlocked"` keeps the `isGuestPhaseGate` sentinel
 * working (`packages/shared-types`).
 */
export declare function createGuestPhaseGate(): {
  readonly id: "guest-unlocked";
  readonly currentPhase: 1;
  readonly phase1Passed: false;
  readonly phase2Passed: false;
  readonly phase3Passed: false;
  readonly phase4Unlocked: false;
  readonly isGuest: true;
  readonly qualificationScore: null;
  readonly placedPhase: null;
  readonly phase1Retention: null;
  readonly phase2Retention: null;
  readonly phase3Retention: null;
  readonly gateCriteria: null;
  readonly createdAt: string;
  readonly updatedAt: string;
};

// Confidence Levels
export declare const CONFIDENCE_LEVELS: {
  readonly NEW: number;
  readonly LEARNING: number;
  readonly FAMILIAR: number;
  readonly KNOWN: number;
  readonly MASTERED: number;
};

// Review Intervals
export declare const REVIEW_INTERVALS: {
  readonly [key: number]: number;
};

// Pagination
export declare const PAGINATION: {
  readonly DEFAULT_PAGE_SIZE: number;
  readonly MAX_PAGE_SIZE: number;
};

// Cache TTL
export declare const CACHE_TTL: {
  readonly VOCABULARY: number;
  readonly USER_PROGRESS: number;
  readonly TTS_AUDIO: number;
};

// Error Messages
export declare const ERROR_MESSAGES: {
  readonly UNAUTHORIZED: string;
  readonly NOT_FOUND: string;
  readonly VALIDATION_ERROR: string;
  readonly SERVER_ERROR: string;
  readonly TTS_ERROR: string;
  readonly CONVERSATION_ERROR: string;
  readonly TONE_GATE_REQUIRED: string;
  readonly SPEECH_API_LATENCY_EXCEEDED: string;
  readonly SCORER_UNAVAILABLE: string;
  readonly QUOTA_EXHAUSTED: string;
  readonly AI_CACHE_ONLY: string;
  readonly HANDWRITING_SUPPRESSED: string;
  readonly INVALID_SYLLABUS_OR_SUBSET: string;
  readonly BRIDGE_NOT_FAST_CASUAL: string;
  readonly BRIDGE_TIER_LOCKED: string;
};

// HTTP status per handwriting rate error code (Epic 36 / Story 36-1)
export declare const HANDWRITING_ERROR_STATUS: {
  readonly HANDWRITING_SUPPRESSED: 403;
  readonly INVALID_SYLLABUS_OR_SUBSET: 422;
};

// HTTP status per path-switch bridge error code (Epic 41 / Story 41-4, 41-5)
export declare const BRIDGE_ERROR_STATUS: {
  readonly BRIDGE_NOT_FAST_CASUAL: 409;
  readonly BRIDGE_TIER_LOCKED: 409;
};

// HSK counts and the syllabus flag (Epic 27 / Story 27.5)
export declare const HSK_SYLLABUSES: {
  readonly HSK_2025: "2025";
  readonly HSK_2021_DRAFT: "2021-draft";
};
export type HskSyllabus = (typeof HSK_SYLLABUSES)[keyof typeof HSK_SYLLABUSES];
export declare const DEFAULT_HSK_SYLLABUS: "2025";
export declare const HSK_COUNTS: {
  readonly [syllabus: string]: {
    readonly words: readonly number[];
    readonly recognitionCharacters: readonly number[];
    readonly writingCharacters: readonly number[] | null;
  };
};
export declare function getCumulativeWordCount(level: number, syllabus?: HskSyllabus): number;
export declare function getCumulativeCharCount(level: number, syllabus?: HskSyllabus): number;
export declare function getCumulativeWritingCharCount(
  level: number,
  syllabus?: HskSyllabus,
): number | null;
export declare function getNewWordCount(level: number, syllabus?: HskSyllabus): number;
export declare function getNewCharCount(level: number, syllabus?: HskSyllabus): number;
export declare function getNewWritingCharCount(
  level: number,
  syllabus?: HskSyllabus,
): number | null;

// SRS skill dimensions (Epic 27)
export declare const SKILL_DIMENSIONS: {
  readonly AUDIO_SPOKEN: "audio_spoken";
  readonly DIGITAL_RECOGNITION: "digital_recognition";
  readonly HANDWRITING: "handwriting";
  readonly GRAMMAR_USAGE: "grammar_usage";
};
export declare const SKILL_DIMENSION_VALUES: readonly string[];
export declare const SRS_ITEM_TYPES: readonly string[];
export declare function isSkillDimension(value: unknown): boolean;

// Review item-type aliases (Epic 35 / Story 35-1)
export declare const REVIEW_ITEM_TYPE_ALIASES: Readonly<Record<string, string>>;
export declare function normalizeReviewItemType(value: unknown): string | null;

// Mastery seam contract (Epic 35 / Story 35-1)
export declare const MASTERY_THRESHOLDS: {
  readonly audio_spoken: {
    readonly minStabilityDays: 21;
    readonly minSuccessfulProductions: 3;
    readonly minSessions: 2;
  };
};
export interface MasteryEvidence {
  skillDimension?: string | null;
  stabilityDays?: number | null;
  productionSuccessCount?: number;
  productionSessionCount?: number;
}
export declare function isMastered(evidence: MasteryEvidence | null | undefined): boolean;
export interface StudiedRow {
  itemType: string;
  itemId: string;
  skillDimension?: string | null;
  studyCount: number;
  stabilityDays?: number | null;
  productionSuccessCount?: number;
  productionSessionCount?: number;
}
export declare function getStudiedSet(
  rows: readonly StudiedRow[],
  query?: { skillDimension?: string; masteredOnly?: boolean },
): ReadonlySet<string>;

// Study band contract (Epic 35 / Story 35-1)
export declare const STUDY_SKILL_MODES: {
  readonly LISTENING_SPEAKING: "listening_speaking";
  readonly READING_RECOGNITION: "reading_recognition";
  readonly WRITING: "writing";
};
export declare const STUDY_SKILL_MODE_VALUES: readonly string[];
export declare const STUDY_BAND_BOUNDS: Record<
  "listening_speaking" | "reading_recognition" | "writing",
  { readonly min: number; readonly max: number }
>;
// Fast Casual band contract (Epic 38 / Story 38-1)
export declare const FAST_CASUAL_BAND_BOUNDS: Record<
  "listening_speaking" | "reading_recognition" | "writing",
  { readonly min: number; readonly max: number }
>;
// Fast Casual post-pivot band contract (Epic 40 / Story 40-2)
export declare const FAST_CASUAL_POST_PIVOT_BAND_BOUNDS: Record<
  "listening_speaking" | "reading_recognition" | "writing",
  { readonly min: number; readonly max: number }
>;
export declare const FAST_CASUAL_RESPONSE_WINDOW_MS: 5000;

// Learning tracks (Epic 27)
export declare const LEARNING_TRACKS: {
  readonly FAST_CASUAL: "fast_casual";
  readonly STANDARD_HSK: "standard_hsk";
};
export declare const LEARNING_TRACK_VALUES: readonly string[];
export declare const TRACK_SOURCES: {
  readonly GOAL_ROUTER: "goal_router";
  readonly MANUAL: "manual";
  readonly MIGRATION: "migration";
  readonly BRIDGE: "bridge";
};
export declare const TRACK_SOURCE_VALUES: readonly string[];
export declare function isLearningTrack(value: unknown): boolean;

// Goal-based router decision matrix (Epic 30 / Story 30-1)
export declare const GOAL_OBJECTIVES: {
  readonly CERTIFICATION: "certification";
  readonly EVERYDAY: "everyday";
  readonly NOT_SURE: "not_sure";
};
export type GoalObjectiveValue = (typeof GOAL_OBJECTIVES)[keyof typeof GOAL_OBJECTIVES];
export declare const GOAL_OBJECTIVE_VALUES: readonly GoalObjectiveValue[];

export declare const GOAL_HORIZONS: {
  readonly WITHIN_3M: "within_3m";
  readonly M3_TO_6M: "3_to_6m";
  readonly M6_TO_12M: "6_to_12m";
  readonly OPEN: "open";
};
export type GoalHorizonValue = (typeof GOAL_HORIZONS)[keyof typeof GOAL_HORIZONS];
export declare const GOAL_HORIZON_VALUES: readonly GoalHorizonValue[];

export declare const HANDWRITING_TOLERANCES: {
  readonly AVOID: "avoid";
  readonly SOME: "some";
  readonly WANT: "want";
};
export type HandwritingToleranceValue =
  (typeof HANDWRITING_TOLERANCES)[keyof typeof HANDWRITING_TOLERANCES];
export declare const HANDWRITING_TOLERANCE_VALUES: readonly HandwritingToleranceValue[];

export declare const GOAL_STUDY_HOURS: {
  readonly within_3m: number;
  readonly "3_to_6m": number;
  readonly "6_to_12m": number;
  readonly open: number;
};

export declare const GOAL_ROUTER_SYLLABUSES: {
  readonly HSK_2025: "2025";
};
export declare const GOAL_ROUTER_SYLLABUS_VALUES: readonly string[];
export declare const DEFAULT_GOAL_ROUTER_SYLLABUS: "2025";

export declare function isGoalObjective(value: unknown): boolean;
export declare function isGoalHorizon(value: unknown): boolean;
export declare function isHandwritingTolerance(value: unknown): boolean;
export declare function isGoalSyllabus(value: unknown): boolean;

export type GoalAnswerField = "objective" | "horizon" | "handwriting" | "syllabusPreference";

export interface GoalAnswerValidationIssue {
  field: GoalAnswerField;
  message: string;
}

export interface NormalizedGoalAnswers {
  objective: GoalObjectiveValue;
  horizon: GoalHorizonValue;
  handwriting: HandwritingToleranceValue;
  syllabusPreference: string | null;
}

export type GoalAnswersValidationResult =
  | { valid: true; value: NormalizedGoalAnswers }
  | { valid: false; errors: GoalAnswerValidationIssue[] };

export declare function validateGoalAnswers(input: unknown): GoalAnswersValidationResult;

export interface GoalDecisionResult {
  track: "fast_casual" | "standard_hsk";
  weeklyStudyHours: number;
  syllabusPreference: string | null;
  goalObjective: GoalObjectiveValue;
}

export declare function decideGoal(answers: unknown): GoalDecisionResult;

export * from "./speaking-guardrail.js";
