/**
 * @file services/wordLookupService.ts
 * @description API service for the reader word popover (Epic 39 / Story 39-5).
 *
 * - `fetchWordLookup` — GET /v1/readers/words/:glyph. A 404 means the glyph has
 *   no word row (not an error): it resolves to `null` so the popover can show
 *   its empty state. Every other failure rethrows.
 * - `saveWord` — POST /v1/readers/words/:wordId/save. The server derives the
 *   skill dimension from the caller's track and the save is never a rating, so
 *   the request carries no body: the client sends neither a dimension nor a
 *   rating. The route queues the word; it does not count as a study.
 * - `recordWordReveal` — POST /v1/readers/words/:wordId/reveal (Epic 40 / Story 40-4).
 *   Best-effort: it never rejects, so a failed log cannot block the reveal.
 *
 * Follows the service layer pattern: every HTTP request goes through a service file.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type { WordLookupResponse } from "../types/api";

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

/** POST /v1/readers/words/:wordId/save — queue a looked-up word; no body, no dimension. */
export async function saveWord(wordId: string): Promise<void> {
  await apiClient.post(ROUTE_PATTERNS.readersWordSave(wordId), undefined, { timeout: 10000 });
}

/**
 * POST /v1/readers/words/:wordId/reveal — log one Pinyin reveal tap (Epic 40 / Story 40-4).
 * Best-effort: it never rejects, so a failed log cannot block the reveal itself.
 */
export async function recordWordReveal(wordId: string): Promise<void> {
  try {
    await apiClient.post(
      ROUTE_PATTERNS.readersWordReveal(wordId),
      { surface: "reader" },
      { timeout: 10000 },
    );
  } catch {
    // Best-effort by contract: the reveal already happened on screen.
  }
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

/** True when the server rejected the save as unauthenticated (401). */
export function isUnauthorizedFailure(error: unknown): boolean {
  return (error as { response?: { status?: number } }).response?.status === 401;
}
