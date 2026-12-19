/**
 * @file services/wordLookupService.ts
 * @description API service for the reader word popover (Epic 39 / Story 39-5).
 *
 * - `fetchWordLookup` — GET /v1/readers/words/:glyph. A 404 means the glyph has
 *   no word row (not an error): it resolves to `null` so the popover can show
 *   its empty state. Every other failure rethrows.
 * - `saveWordToReview` — POST /v1/review/result for a word item. The item id is
 *   `wordId` (review rows key on `Word.id`, not the glyph) and the skill
 *   dimension is the lookup's server-derived `saveDimension`; the client never
 *   computes either. The rating is `again`: a save records no recall, so it must
 *   not count as a correct answer toward `audio_spoken` mastery. It schedules the
 *   item for the next day, which is what adding to the queue means.
 *
 * Follows the service layer pattern: every HTTP request goes through a service file.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { SkillDimension } from "@mandarin/shared-types";
import { apiClient } from "shared/api";
import type { WordLookupResponse } from "../types/api";

/** Rating sent by a reader save. See the file header for why it is `again`. */
export const READER_SAVE_RATING = "again";

/**
 * GET /v1/readers/words/:glyph. Resolves to `null` when the glyph has no word row.
 */
export async function fetchWordLookup(glyph: string): Promise<WordLookupResponse | null> {
  try {
    const response = await apiClient.get(ROUTE_PATTERNS.readersWordByGlyph(glyph), {
      timeout: 10000,
    });
    return response.data.data ?? response.data;
  } catch (error) {
    if ((error as { response?: { status?: number } }).response?.status === 404) {
      return null;
    }
    throw error;
  }
}

/** The save target: the lookup's `wordId` and `saveDimension`. */
export type WordSaveTarget = {
  wordId: string;
  skillDimension: SkillDimension;
};

/** POST /v1/review/result — save a word to the review queue for the given dimension. */
export async function saveWordToReview(target: WordSaveTarget): Promise<void> {
  await apiClient.post(
    ROUTE_PATTERNS.reviewResult,
    {
      itemType: "word",
      itemId: target.wordId,
      rating: READER_SAVE_RATING,
      skillDimension: target.skillDimension,
    },
    { timeout: 10000 },
  );
}

/**
 * True when a failed request is an offline failure: the browser reports no
 * connection, or the client saw a network error with no response. The popover
 * shows its offline copy for these instead of a generic error.
 */
export function isOfflineFailure(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  return (error as { code?: string }).code === "ERR_NETWORK";
}
