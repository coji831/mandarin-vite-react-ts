/**
 * @file apps/backend/src/modules/review/types/review.ts
 * @description Type definitions for the Review module
 */

import type { Prisma, SrsCardState, SrsState } from "@prisma/client";
import type { ContentFile } from "../../../shared/utils/contentUtils.js";

/** A review item as returned by the service (after merging content + SRS state). */
export interface ReviewItemOutput {
  id: string;
  itemType: string;
  itemId: string;
  front: string;
  back: string;
  category: string;
  character: string | null;
  meaning: string | null;
  /** The word's stored pinyin with its tones (numbered or marked); word items only. */
  pinyin?: string | null;
  pinyinPlain: string;
  correctTone: number | null;
  studyCount: number;
  correctCount: number;
  nextReview: string;
  intervalDays: number;
  options?: Array<{ glyph: string; meaning: string; id: string }>;
  radicalId?: string;
  radicalGlyph?: string;
  /**
   * The SRS skill dimension this item's queue is scheduled on (Epic 35 /
   * Story 35-3). `null` = the legacy (pre-Epic-27) row used by the four
   * review-lane types; `word` items use `digital_recognition`.
   */
  skillDimension: string | null;
}

/** Minimal Word projection needed to build a `word` review item. */
export interface ReviewWordSource {
  id: string;
  simplified: string | null;
  pinyin: string | null;
  meaning: string | null;
  /** The word's HSK levels; the run introduces level 1 words first. */
  wordHskLevels?: Array<{ hskLevel: number }>;
}

/**
 * Repository interface consumed by ReviewService.
 *
 * P0-1 stopgap (Story 24-1): `findByUserAndTypes`/`countDue` accept
 * `userId: string | undefined` and MUST reject `undefined` before any Prisma
 * call (Prisma drops `undefined` where-keys, which would leak every user's
 * rows). The implementation returns empty / 0 for `undefined`.
 */
export interface IReviewRepository {
  findByUserAndTypes(userId: string | undefined, types: readonly string[]): Promise<SrsRecord[]>;
  /** HSK 1-2 word source pool for the `word` review queue (Story 35-3). */
  findWordReviewPool(): Promise<ReviewWordSource[]>;
  findByUserAndItem(
    userId: string,
    itemType: string,
    itemId: string,
    skillDimension?: string | null,
  ): Promise<SrsRecord | null>;
  upsert(
    userId: string,
    itemType: string,
    itemId: string,
    data: {
      studyCount: number;
      correctCount: number;
      lastReviewed: Date;
      nextReview: Date;
      intervalDays: number;
      source: string;
      /** FSRS scheduling columns (Epic 45 / Story 45-04): written on every rating. */
      state?: SrsState;
      lapses?: number;
      difficulty?: number;
      elapsedDays?: number;
      scheduledDays?: number;
      /** Mastery backing (Epic 35 / Story 35-2) — audio_spoken rows only. */
      stabilityDays?: number;
      productionSuccessCount?: number;
      productionSessionCount?: number;
      lastProductionAt?: Date | null;
    },
    skillDimension?: string | null,
    afterWrite?: (tx: Prisma.TransactionClient) => Promise<void>,
  ): Promise<SrsCardState>;
  countDue(userId: string | undefined, type: string): Promise<number>;
}

/** SRS record shape from the ReviewItem table. */
export interface SrsRecord {
  id: string;
  itemType: string;
  itemId: string;
  skillDimension?: string | null;
  studyCount: number;
  correctCount: number;
  lastReviewed: Date | null;
  nextReview: Date;
  intervalDays: number;
  /** FSRS scheduling columns (Epic 45 / Story 45-01) — present on SrsCardState rows. */
  state?: SrsState;
  lapses?: number;
  difficulty?: number;
  elapsedDays?: number;
  scheduledDays?: number;
  /** Mastery backing (Epic 35 / Story 35-2) — present on SrsCardState rows. */
  stabilityDays?: number | null;
  productionSuccessCount?: number;
  productionSessionCount?: number;
  lastProductionAt?: Date | null;
}

/** Rating input for recordRating. */
export interface RatingInput {
  itemType: string;
  itemId: string;
  rating: string;
  source?: string;
  /** One of `SKILL_DIMENSIONS`; omitted/undefined = the legacy (null) row. */
  skillDimension?: string | null;
  /** Optional client-reported response latency (ms); carried on `review_rating`. */
  responseMs?: number;
}

/** Result returned after recording a rating. */
export interface RatingResult {
  nextReview: Date;
  intervalDays: number;
  studyCount: number;
}

/** Options for getReviewItems. */
export interface ReviewOptions {
  source?: string;
  type?: string;
  limit?: number;
}

/** Content item shape (from content JSON files). Re-exported from ContentFile for backward compatibility. */
export type ContentItem = ContentFile;

/** PinyinCombination row shape. */
export interface PinyinCombo {
  id: string;
  initialId: string;
  finalId: string;
  tone: number;
  syllable: string;
  character: string | null;
  meaning: string | null;
}
