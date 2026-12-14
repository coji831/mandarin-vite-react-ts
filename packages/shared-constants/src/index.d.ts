/**
 * TypeScript definitions for shared constants
 * Provides IDE autocomplete for JavaScript exports
 */

// Route Patterns
export declare const ROUTE_PATTERNS: {
  readonly health: string;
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
  readonly progressionRadicalProgress: string;
  readonly progressionRadicalProgressById: (radicalId: string) => string;
  readonly quizAttempts: string;
  readonly quizAttemptAnswer: (id: string) => string;
  readonly quizAttemptComplete: (id: string) => string;
  readonly reviewItems: string;
  readonly reviewResult: string;
  readonly reviewDueCount: string;
  readonly radicals: string;
  readonly radicalsById: (radicalId: string) => string;
  readonly radicalsByCharacter: (glyph: string) => string;
  readonly radicalsCharacters: (radicalId: string) => string;
  readonly foundationsPinyinTones: string;
  readonly foundationsPinyinCharacterMap: string;
  readonly foundationsStrokes: string;
  readonly toneGateDrills: string;
  readonly toneGateStatus: string;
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
};
export declare const TRACK_SOURCE_VALUES: readonly string[];
export declare function isLearningTrack(value: unknown): boolean;
