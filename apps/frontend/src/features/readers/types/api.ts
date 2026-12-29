/**
 * @file types/api.ts
 * @description API response types for the readers feature — mirrors backend shape.
 * Story 21.4: Reading UI + LexicalHub Phase 1
 * Story 21.5: Audio Sync types
 * Story 39-4: Render mode, per-token pill eligibility, optional sentence/word pinyin.
 *   Mirrors apps/backend/src/modules/readers/types/readers.ts (PassageViewWord,
 *   PassageViewSentence, PassageResponseData.mode).
 */
import type { SkillDimension } from "@mandarin/shared-types";

/**
 * Server-decided render mode (Epic 39). The client never chooses it.
 * `pinyin_assisted` — transcript Pinyin on, no pills.
 * `rolling_preview` — transcript Pinyin on, pills on `pillEligible` tokens.
 * `clean_hanzi` — no Pinyin anywhere in the passage view.
 */
export type ReaderMode = "pinyin_assisted" | "rolling_preview" | "clean_hanzi";

/** Raw word object returned by the backend API. */
export type WordApiResponse = {
  glyph: string;
  wordId: string | null;
  hskLevel: number | null;
  /** Absent (not null) in `clean_hanzi`. */
  pinyin?: string | null;
  isKnown: boolean;
  /** True only in `rolling_preview` on an `audio_spoken`-mastered word. */
  pillEligible?: boolean;
  /** Pill ordering among eligible tokens; null for every other token. */
  pillRank?: number | null;
};

/** Raw enriched sentence returned by the backend API. */
export type SentenceApiResponse = {
  index: number;
  text: string;
  /** Sentence pinyin; present in every mode (Epic 54 / Story 54-3). */
  pinyin?: string;
  /** English translation; null when the passage has none (Epic 54 / Story 54-1). */
  translation?: string | null;
  words: WordApiResponse[];
};

/**
 * Response body for GET /v1/readers/words/:glyph (Epic 39 / Story 39-3, unwrapped
 * from `data`). `wordId` is the save item id; `saveDimension` is server-derived
 * from the learner's track and is `null` for a guest (Save disabled).
 */
export type WordLookupResponse = {
  glyph: string;
  wordId: string;
  pinyin: string | null;
  toneNumbers: number[];
  gloss: string | null;
  saveDimension: SkillDimension | null;
};

/**
 * One item of GET /v1/readers/passages?hskLevel= (Epic 54 / Story 54-2). `knownShare` is
 * the 0-1 share of Hanzi word tokens the caller knows (studied words only), `null` for a
 * guest. `completed` is true once the caller finished the text.
 */
export type PassageSummary = {
  id: string;
  title: string;
  hskLevel: number;
  wordCount?: number;
  /** The stored 0-1 ratio from generation time. Not a learner measure; see `knownShare`. */
  knownWordRatio?: number;
  knownShare: number | null;
  completed: boolean;
};

/** Raw response body for GET /v1/readers/passages/:id (inner data shape). */
export type PassageDetailApiResponse = {
  id: string;
  title: string;
  hskLevel: number;
  /** Real stored word count (the number the library card prints). */
  wordCount?: number;
  /** Server render mode. Absent or unknown means the client fails closed. */
  mode?: ReaderMode;
  sentences: SentenceApiResponse[];
};

/**
 * Response body for GET /v1/progression/pivot-status (Epic 40 / Story 40-5, unwrapped).
 * `pivoted` is the effective flag (eligible and acknowledged); the reader switches on
 * it only. `eligible` and `acknowledged` drive the one-time preview. The readiness
 * block is diagnostic and never gates the reader.
 */
export type PivotStatusResponse = {
  pivoted: boolean;
  eligible: boolean;
  acknowledged: boolean;
  track: string | null;
  masteredSpoken: number;
  threshold: number;
  readiness: {
    dependencyRatio: number | null;
    homophoneClusters: number;
  };
};

/**
 * One reading recommendation (Epic 39 / Story 39-6). Mirrors the backend
 * `PassageRecommendation`: the payload carries the passage id and the stated
 * reason only. The title and HSK level come from the passage list.
 */
export type ReaderRecommendation = {
  passageId: string;
  reason: string;
};

/** One homophone of the drilled character (GET /v1/characters/:glyph/homophones). */
export type CharacterHomophone = {
  glyph: string;
  pinyin: string;
  tone: number;
  meaning: string | null;
};

/** One reading of the drilled character with the characters that share it. */
export type CharacterHomophoneReading = {
  pinyin: string;
  tone: number;
  homophones: CharacterHomophone[];
};

/** Response body for GET /v1/characters/:glyph/homophones (Epic 40 / Story 40-7, unwrapped). */
export type CharacterHomophonesResponse = {
  glyph: string;
  readings: CharacterHomophoneReading[];
};

/** Response body for POST /v1/study/typing/verify (Epic 40 / Story 40-3, unwrapped). */
export type TypingVerifyResponse = {
  is_correct: boolean;
};

/**
 * One part of GET /v1/characters/:glyph/decomposition (Epic 54 / Story 54-4). `isRadical` is
 * true when the part is a curated Kangxi radical; such a part links to the radical library.
 */
export type CharacterComponentApiResponse = {
  glyph: string;
  type: string;
  meaning: string | null;
  isRadical: boolean;
};

/** Response body for GET /v1/characters/:glyph/decomposition (unwrapped from `data`). */
export type CharacterDecompositionResponse = {
  glyph: string;
  components: CharacterComponentApiResponse[];
};
