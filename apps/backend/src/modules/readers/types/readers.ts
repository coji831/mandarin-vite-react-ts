/**
 * @file apps/backend/src/modules/readers/types/readers.ts
 * @description Type definitions for the Readers (Graded Readers) module.
 *
 * Clean Architecture: Domain types (entities, value objects).
 */

import type { MasteryEvidence } from "@mandarin/shared-constants";
import type { ReaderMode } from "../services/readerMode.js";
import type { WordSaveDimension } from "../services/wordLookup.js";

/** A single word segment produced by the segmenter. */
export interface WordSegment {
  text: string;
  wordId: string | null;
  start: number;
  end: number;
}

/** A single word with enrichment data for display. */
export interface EnrichedWord {
  glyph: string;
  wordId: string | null;
  hskLevel: number | null;
  pinyin: string | null;
  isKnown: boolean;
}

/** A sentence enriched with word-level data. */
export interface EnrichedSentence {
  index: number;
  text: string;
  pinyin: string;
  /** English translation of the sentence; null when the passage has none (generated passages). */
  translation: string | null;
  words: EnrichedWord[];
}

/** HSK profile for a passage — computed after segmentation. */
export interface HskProfile {
  distribution: Record<number, number>;
  unknownRatio: number;
  knownWordRatio: number;
  totalWords: number;
}

/** Passage as stored in the database. */
export interface PassageRecord {
  id: string;
  hskLevel: number;
  passageIndex: number;
  title: string;
  content: PassageContent;
  wordCount: number;
  knownWordRatio: number;
  targetHskLevel: number;
  generatedById: string | null;
  generatedAt: Date;
  accessCount: number;
  lastAccessedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * One item of `GET /v1/readers/passages` (Epic 54 / Story 54-2). `knownShare` is the
 * share of the passage's Hanzi word tokens whose word is in the caller's studied set
 * (0-1), or `null` for a guest. `completed` is true once the caller finished the text.
 */
export interface PassageListItem extends PassageRecord {
  knownShare: number | null;
  completed: boolean;
}

/** Passage content JSON structure. */
export interface PassageContent {
  sentences: PassageSentence[];
  metadata?: Record<string, unknown>;
}

/** A single sentence within a passage. */
export interface PassageSentence {
  index: number;
  text: string;
  /** English translation; absent on passages seeded before translations existed. */
  translation?: string | null;
}

/**
 * A passage token as served (Epic 39 / Story 39-2). `pillEligible` is true only in
 * `rolling_preview` on a word whose `audio_spoken` evidence passes the shared
 * `isMastered` predicate. `pillRank` orders the eligible tokens (foundational
 * anchors first, then reading order); it is null for every other token.
 *
 * `pinyin` is ABSENT, not null, in `clean_hanzi` (Epic 39 / Story 39-2 prerequisite):
 * reveal data comes only from the on-demand word lookup, never from the passage.
 * The sentence `pinyin` is served in every mode (Epic 54 / Story 54-3).
 */
export interface PassageViewWord extends Omit<EnrichedWord, "pinyin"> {
  pinyin?: string | null;
  pillEligible: boolean;
  pillRank: number | null;
}

/** A word row as the reader lookup reads it (Epic 39 / Story 39-3). */
export interface WordRecord {
  id: string;
  simplified: string | null;
  pinyin: string | null;
  meaning: string | null;
}

/**
 * Word lookup result for one tapped glyph (Epic 39 / Story 39-3). `saveDimension`
 * is derived on the server from the caller's track; the client cannot set it.
 * `wordId` is the `itemId` for the one-tap review save (`Word.id`, the key the
 * review queue uses; the glyph is not).
 */
export interface WordLookupData {
  glyph: string;
  wordId: string;
  pinyin: string | null;
  toneNumbers: number[];
  gloss: string | null;
  saveDimension: WordSaveDimension;
}

/**
 * Result of a one-tap reader save (Epic 39 / Story 39-3, save path). `saveDimension`
 * is the server-derived dimension the word was queued on; the caller never supplies it.
 */
export interface WordSaveData {
  wordId: string;
  saveDimension: Exclude<WordSaveDimension, null>;
}

/**
 * A sentence as served (Epic 39 / Story 39-2). `pinyin` is present in every mode (Epic 54 /
 * Story 54-3); the optional type keeps a passage without it readable.
 */
export interface PassageViewSentence extends Omit<EnrichedSentence, "pinyin" | "words"> {
  pinyin?: string;
  words: PassageViewWord[];
}

/**
 * One reading recommendation (Epic 39 / Story 39-6). `reason` is the stated score
 * reason shown on the Browse strip; the item carries no other passage data.
 */
export interface PassageRecommendation {
  passageId: string;
  reason: string;
}

/** `audio_spoken` SRS evidence for one word: the input to the shared `isMastered` rule. */
export interface AudioSpokenEvidence extends MasteryEvidence {
  itemId: string;
}

/** Result of reading or generating a passage: the view plus the server-derived render mode. */
export interface PassageReadModel {
  passage: PassageRecord;
  segments: WordSegment[];
  hskProfile: HskProfile;
  enrichedSentences: PassageViewSentence[];
  mode: ReaderMode;
}

/** Response shape for passage endpoints (dates serialized to ISO strings). */
export interface PassageResponseData {
  id: string;
  hskLevel: number;
  passageIndex: number;
  title: string;
  wordCount: number;
  knownWordRatio: number;
  targetHskLevel: number;
  generatedById: string | null;
  generatedAt: string;
  accessCount: number;
  lastAccessedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Render mode, decided server-side; the client cannot override it. */
  mode: ReaderMode;
  sentences: PassageViewSentence[];
  segments: WordSegment[];
  hskProfile: HskProfile;
}

/** Input for creating a new passage. */
export interface CreatePassageInput {
  hskLevel: number;
  passageIndex: number;
  title: string;
  content: PassageContent;
  wordCount: number;
  knownWordRatio: number;
  targetHskLevel: number;
  generatedById: string;
}
