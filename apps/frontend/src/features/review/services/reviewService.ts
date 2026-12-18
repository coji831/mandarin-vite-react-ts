/**
 * reviewService.ts
 * Phase 1 Review — API calls for fetching items and recording ratings.
 *
 * Epic 35 / Story 35-3 (F2): `recordRating` carries the item's optional
 * `skillDimension` so dimensioned rows (`word` → `digital_recognition`,
 * `audio_spoken` mastery) are written on the row the read came from. When the
 * item has no dimension the request body stays the legacy `{ itemType, itemId,
 * rating }` shape.
 */
import type { SkillDimension } from "@mandarin/shared-types";
import { apiClient } from "shared/api";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { ReviewItem, Rating, RatingResult } from "../types";

class ReviewService {
  /**
   * Fetch review items from the specified source and type.
   */
  async fetchItems(source: string, type: string, limit: number = 20): Promise<ReviewItem[]> {
    const response = await apiClient.get(ROUTE_PATTERNS.reviewItems, {
      params: { source, type, limit },
    });
    return response.data;
  }

  /**
   * Record a rating for a review item.
   *
   * `skillDimension` is sent only when the item carries one (Epic 35 / Story
   * 35-3, F2): a word item is scheduled on `digital_recognition`, so omitting
   * it would land the rating on the legacy null-dimension row the word queue
   * never reads. Legacy items keep the unchanged body.
   */
  async recordRating(
    itemType: string,
    itemId: string,
    rating: Rating,
    skillDimension?: SkillDimension | null,
  ): Promise<RatingResult> {
    const body: {
      itemType: string;
      itemId: string;
      rating: Rating;
      skillDimension?: SkillDimension;
    } = { itemType, itemId, rating };
    if (skillDimension !== undefined && skillDimension !== null) {
      body.skillDimension = skillDimension;
    }
    const response = await apiClient.post(ROUTE_PATTERNS.reviewResult, body);
    return response.data;
  }

  /**
   * Get count of due items for a given type.
   */
  async getDueCount(type: string): Promise<{ count: number }> {
    const response = await apiClient.get(ROUTE_PATTERNS.reviewDueCount, {
      params: { type },
    });
    return response.data;
  }
}

export const reviewService = new ReviewService();
