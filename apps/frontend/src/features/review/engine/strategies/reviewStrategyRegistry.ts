/**
 * reviewStrategyRegistry.ts
 * Review strategy registry
 *
 * Maps item type strings to their strategy implementations.
 *
 * Epic 35 / Story 35-3 (D7): `word` reuses the pinyin step — the card shows
 * the word glyph and the learner types its pinyin, so no new card component
 * is introduced. Every canonical `SRS_ITEM_TYPES` member resolves here.
 */

import type { ReviewStrategy } from "../types";
import { pinyinReviewStrategy } from "./PinyinReviewStrategy";
import { toneReviewStrategy } from "./ToneReviewStrategy";
import { radicalMeaningReviewStrategy } from "./RadicalMeaningReviewStrategy";
import { characterRadicalReviewStrategy } from "./CharacterRadicalReviewStrategy";

export const REVIEW_STRATEGIES: Record<string, ReviewStrategy> = {
  "pinyin-syllable": pinyinReviewStrategy,
  "tone-syllable": toneReviewStrategy,
  radical: radicalMeaningReviewStrategy,
  "character-radical": characterRadicalReviewStrategy,
  word: pinyinReviewStrategy,
};

/** Look up a review strategy by item type */
export function getReviewStrategy(itemType: string): ReviewStrategy | undefined {
  return REVIEW_STRATEGIES[itemType];
}
