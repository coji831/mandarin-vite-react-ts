/**
 * @file apps/backend/src/modules/readers/types/readers.ts
 * @description Type definitions for the Readers (Graded Readers) module.
 *
 * Clean Architecture: Domain types (entities, value objects).
 */

import type { MasteryEvidence } from "@mandarin/shared-constants";
import type { ReaderMode } from "../services/readerMode.js";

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

/** Passage content JSON structure. */
export interface PassageContent {
  sentences: PassageSentence[];
  metadata?: Record<string, unknown>;
}

/** A single sentence within a passage. */
export interface PassageSentence {
  index: number;
  text: string;
}

/**
 * A passage token as served (Epic 39 / Story 39-2). `pillEligible` is true only in
 * `rolling_preview` on a word whose `audio_spoken` evidence passes the shared
 * `isMastered` predicate. `pillRank` orders the eligible tokens (foundational
 * anchors first, then reading order); it is null for every other token.
 */
export interface PassageViewWord extends EnrichedWord {
  pillEligible: boolean;
  pillRank: number | null;
}

/**
 * A sentence as served (Epic 39 / Story 39-2). `pinyin` is ABSENT, not empty, in
 * `clean_hanzi`: the server omits the key rather than leaving it for CSS to hide.
 */
export interface PassageViewSentence extends Omit<EnrichedSentence, "pinyin" | "words"> {
  pinyin?: string;
  words: PassageViewWord[];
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
