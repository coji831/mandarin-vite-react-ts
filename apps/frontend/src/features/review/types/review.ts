/**
 * Review item types for Phase 1 content.
 * `word` is the fifth canonical SRS item type (Epic 35 / Story 35-3); the
 * legacy Phase 1 entries stay for back-compat payloads.
 */
import type { SkillDimension } from "@mandarin/shared-types";

export type ReviewItemType =
  | "pinyin-initial"
  | "pinyin-final"
  | "pinyin-combination"
  | "tone-identification"
  | "tone-pair"
  | "tone-rule"
  | "stroke-reference"
  | "pinyin-syllable"
  | "tone-syllable"
  | "vocabulary"
  | "radical"
  | "character-radical"
  | "word";

/** Rating options for SRS review */
export type Rating = "again" | "good" | "easy";

/** Source of review items */
export type ReviewSource = "due" | "recent" | "all";

/** Phase in the three-step active recall flow. */
export type ReviewStep = "pick" | "pinyin" | "tone" | "option" | "result" | "complete";

/** Accumulated session results shown on the completion screen. */
export type ReviewSessionResult = {
  pinyinCorrect: number;
  pinyinTotal: number;
  toneCorrect: number;
  toneTotal: number;
  ratings: { easy: number; good: number; again: number };
};

/** A single review item (from API or generated) */
export type ReviewItem = {
  id: string;
  itemType: ReviewItemType;
  itemId: string;
  front: string;
  back: string;
  category?: string;
  nextReview?: string;
  intervalDays?: number;
  /** How many times the learner has studied this item; 0 for an unstudied word (the run's new word). */
  studyCount?: number;
  /** The hanzi character for display (falls back to `front`) */
  character?: string;
  /** Pinyin without tone marks (e.g., "hao"). Phase 3: prefer `plainPinyin`. */
  plainPinyin?: string;
  /**
   * @deprecated Use `plainPinyin` instead (wire name unchanged; kept as a
   * back-compat alias so legacy payloads keep working).
   */
  pinyinPlain?: string;
  /** Stored pinyin with its tones ("xi3 huan5" or marked); word items only. */
  pinyin?: string | null;
  /** Correct tone number (0-4) */
  correctTone?: number;
  /** English meaning */
  meaning?: string;
  /** Multiple-choice options (for character-radical review items) */
  options?: Array<{ glyph: string; meaning: string; id: string }>;
  /**
   * SRS skill dimension this item's queue is scheduled on (Epic 35 / Story
   * 35-3, F2). `word` items use `digital_recognition`; `null`/absent = the
   * legacy row used by the four review-lane types. Carried back on rating so
   * the write lands on the same row the read came from.
   */
  skillDimension?: SkillDimension | null;
  /** Fast Casual only (Epic 38): answer window in ms; absent = the shared 5 s default. */
  responseWindowMs?: number;
  /** Fast Casual only (Epic 38): whether the prompt audio may be replayed. */
  replayAllowed?: boolean;
};

/** Result of recording a rating */
export type RatingResult = {
  nextReview: string;
  intervalDays: number;
  studyCount: number;
};

/** A content type group shown in the picker */
export type ContentTypeGroup = {
  type: string;
  label: string;
  icon: string;
  description: string;
};
