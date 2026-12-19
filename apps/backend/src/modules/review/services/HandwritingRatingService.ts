/**
 * @file apps/backend/src/modules/review/services/HandwritingRatingService.ts
 * @description Handwriting self-grade rating (Epic 36 / Story 36-2).
 *
 * Order of checks: the `fast_casual` track suppresses handwriting (403), then
 * subset enforcement (422: a character, or any character of a word, outside
 * `Character.isHskHandwritingSubset`). On success the self-grade is written
 * through `ReviewService.recordRating` with `skillDimension: "handwriting"` and
 * no other dimension. `POST /v1/review/result` is untouched.
 */
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import type { HandwritingRepository } from "../repositories/HandwritingRepository.js";
import type { ReviewService } from "./ReviewService.js";
import type { RatingResult } from "../types/review.js";

export const HANDWRITING_ITEM_TYPES = ["character", "word"] as const;
export const HANDWRITING_MODES = ["guided_trace", "clean_recall"] as const;
export const HANDWRITING_SELF_GRADES = ["needs_practice", "got_it"] as const;

export type HandwritingItemType = (typeof HANDWRITING_ITEM_TYPES)[number];
export type HandwritingSelfGrade = (typeof HANDWRITING_SELF_GRADES)[number];

export interface HandwritingRateInput {
  itemType: HandwritingItemType;
  itemId: string;
  mode: (typeof HANDWRITING_MODES)[number];
  self_grade: HandwritingSelfGrade;
}

/** Thrown when the learner's track is `fast_casual`. */
export class HandwritingSuppressedError extends Error {
  constructor() {
    super("Failed to rate handwriting: track suppresses handwriting");
    this.name = "HandwritingSuppressedError";
  }
}

/** Thrown when the item is not (entirely) in the writing subset. */
export class InvalidHandwritingSubsetError extends Error {
  constructor() {
    super("Failed to rate handwriting: item is outside the writing subset");
    this.name = "InvalidHandwritingSubsetError";
  }
}

const SELF_GRADE_TO_RATING: Record<HandwritingSelfGrade, "again" | "good"> = {
  needs_practice: "again",
  got_it: "good",
};

export class HandwritingRatingService {
  constructor(
    private readonly reviewService: Pick<ReviewService, "recordRating">,
    private readonly handwritingRepository: Pick<
      HandwritingRepository,
      "findTrack" | "findCharacterForHandwriting" | "findWordForHandwriting"
    >,
  ) {}

  async rate(userId: string, input: HandwritingRateInput): Promise<RatingResult> {
    const track = await this.handwritingRepository.findTrack(userId);
    if (track === "fast_casual") throw new HandwritingSuppressedError();

    const canonicalId = await this.resolveSubsetItemId(input.itemType, input.itemId);
    if (canonicalId === null) throw new InvalidHandwritingSubsetError();

    return this.reviewService.recordRating(userId, {
      itemType: input.itemType,
      itemId: canonicalId,
      rating: SELF_GRADE_TO_RATING[input.self_grade],
      skillDimension: SKILL_DIMENSIONS.HANDWRITING,
    });
  }

  /**
   * The canonical id (Character.id / Word.id) of an in-subset item, or `null`
   * when it is unknown or outside the subset. The SRS row is keyed by this id so
   * an id-addressed and a glyph-addressed request share one handwriting row.
   */
  private async resolveSubsetItemId(
    itemType: HandwritingItemType,
    itemId: string,
  ): Promise<string | null> {
    if (itemType === "character") {
      const character = await this.handwritingRepository.findCharacterForHandwriting(itemId);
      return character?.isHskHandwritingSubset === true ? character.id : null;
    }
    const word = await this.handwritingRepository.findWordForHandwriting(itemId);
    if (!word || word.characterFlags.length === 0 || !word.characterFlags.every(Boolean)) {
      return null;
    }
    return word.id;
  }
}
