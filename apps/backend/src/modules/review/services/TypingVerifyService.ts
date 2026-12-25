/**
 * @file apps/backend/src/modules/review/services/TypingVerifyService.ts
 * @description Pinyin-IME typing verify (Epic 40 / Story 40-3;
 * `ROUTE_PATTERNS.studyTypingVerify`).
 *
 * Checks the learner's chosen candidate character against the item's glyph.
 * The outcome is written through `ReviewService.recordRating` on the
 * `digital_recognition` dimension: `"good"` for a correct candidate,
 * `"again"` for a wrong one. The SRS write is one atomic upsert on
 * `(userId, itemType, itemId, skillDimension)`; no `ReviewLog` row and no
 * per-row digital_recognition column is written. If the item lookup or the
 * write throws, no SRS write happens.
 */
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import type { ActivityService } from "../../activity/index.js";
import type { HandwritingRepository } from "../repositories/HandwritingRepository.js";
import type { ReviewService } from "./ReviewService.js";

export interface TypingVerifyInput {
  itemId: string;
  candidate: string;
}

export interface TypingVerifyResult {
  is_correct: boolean;
}

/** Thrown when the typing item does not exist. */
export class TypingItemNotFoundError extends Error {
  constructor() {
    super("Failed to verify typing: item not found");
    this.name = "TypingItemNotFoundError";
  }
}

/** The primary reading's Pinyin, or `null` when the character has none. */
function primarySyllable(readings: unknown): string | null {
  const first = Array.isArray(readings) ? (readings[0] as { pinyin?: unknown } | undefined) : null;
  return typeof first?.pinyin === "string" && first.pinyin.length > 0 ? first.pinyin : null;
}

export class TypingVerifyService {
  constructor(
    private readonly reviewService: Pick<ReviewService, "recordRating">,
    private readonly handwritingRepository: Pick<HandwritingRepository, "findCharacterForTyping">,
    private readonly activityService: Pick<ActivityService, "record">,
  ) {}

  async verify(userId: string, input: TypingVerifyInput): Promise<TypingVerifyResult> {
    const character = await this.handwritingRepository.findCharacterForTyping(input.itemId);
    if (character === null) throw new TypingItemNotFoundError();

    const isCorrect = input.candidate === character.glyph;
    await this.reviewService.recordRating(userId, {
      itemType: "character",
      itemId: character.id,
      rating: isCorrect ? "good" : "again",
      skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
    });
    // Story 40-5: a wrong candidate is logged by syllable, after the SRS write succeeded.
    const syllable = primarySyllable(character.readings);
    if (!isCorrect && syllable !== null) {
      this.activityService.record(userId, {
        type: "typing_candidate_wrong",
        payload: { itemId: character.id, syllable },
      });
    }
    return { is_correct: isCorrect };
  }
}
