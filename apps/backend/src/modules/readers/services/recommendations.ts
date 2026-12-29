/**
 * @file apps/backend/src/modules/readers/services/recommendations.ts
 * @description Pure rule-and-score passage recommendations (Epic 39 / Story 39-6).
 *
 * A passage scores by the share of its Hanzi tokens whose word is in the caller's
 * studied set (`getStudiedSet`, owned by Epic 35; this module declares no studied
 * rule of its own). Passages with zero overlap are dropped, the rest are ranked by
 * share and at most `RECOMMENDATION_LIMIT` are returned. No LLM, no embedding. No
 * Prisma and no request object. The only async export, `mapWithConcurrency`, takes
 * its I/O as a callback, so the module itself performs none.
 */
import type { PassageRecommendation, WordSegment } from "../types/readers.js";
import { isWordGlyph } from "./wordLookup.js";

/**
 * The single backend source for the recommendation cap. The frontend mirrors it in
 * `apps/frontend/src/features/readers/hooks/useRecommendations.ts` (kept in step by hand).
 */
export const RECOMMENDATION_LIMIT = 3;

/** Cold-cache segmentations in flight at once while scoring candidate passages. */
export const RECOMMENDATION_SEGMENT_CONCURRENCY = 4;

/**
 * Map `items` through an async `mapper` with at most `limit` calls in flight. Results
 * keep the input order, so a caller's ordering (and the ranking tie-break) is unchanged.
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array<R>(items.length);
  let next = 0;
  const workerCount = Math.min(Math.max(1, Math.floor(limit)), items.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

/** A passage as the scorer reads it: its Hanzi tokens, in reading order. */
export interface RecommendationCandidate {
  passageId: string;
  /** Word id per Hanzi token, `null` for a token the segmenter did not map to a word. */
  tokenWordIds: ReadonlyArray<string | null>;
}

/**
 * The Hanzi tokens of a passage, as word ids. Non-Hanzi runs (punctuation, spaces,
 * Latin text) are not tokens and never count toward a passage's share.
 */
export function hanziTokenWordIds(segments: readonly WordSegment[]): Array<string | null> {
  return segments.filter((segment) => isWordGlyph(segment.text)).map((segment) => segment.wordId);
}

/**
 * The share (0-1) of a passage's Hanzi tokens whose word is in the studied set. The same
 * token rule as `rankRecommendations`: a token counts only when it maps to a word, and a
 * passage with no Hanzi token reads 0.
 */
export function knownShareOf(
  tokenWordIds: ReadonlyArray<string | null>,
  studiedKeys: ReadonlySet<string>,
): number {
  if (tokenWordIds.length === 0) return 0;
  const known = tokenWordIds.filter(
    (wordId) => wordId !== null && studiedKeys.has(`word:${wordId}`),
  ).length;
  return known / tokenWordIds.length;
}

/**
 * Rank candidate passages by the share of their tokens in the studied set.
 *
 * `studiedKeys` is the `getStudiedSet` output, keyed `word:<wordId>`. A passage
 * with no studied token is excluded. Ties keep the input order (the sort is
 * stable), so the caller's passage order breaks them deterministically.
 */
export function rankRecommendations(
  candidates: readonly RecommendationCandidate[],
  studiedKeys: ReadonlySet<string>,
  limit: number = RECOMMENDATION_LIMIT,
): PassageRecommendation[] {
  const scored: Array<{ passageId: string; share: number; studiedWords: number }> = [];

  for (const candidate of candidates) {
    const total = candidate.tokenWordIds.length;
    if (total === 0) continue;

    const studiedTokens = candidate.tokenWordIds.filter(
      (wordId): wordId is string => wordId !== null && studiedKeys.has(`word:${wordId}`),
    );
    if (studiedTokens.length === 0) continue;

    scored.push({
      passageId: candidate.passageId,
      share: studiedTokens.length / total,
      studiedWords: new Set(studiedTokens).size,
    });
  }

  scored.sort((a, b) => b.share - a.share);

  return scored.slice(0, limit).map((entry) => ({
    passageId: entry.passageId,
    reason: `Uses ${entry.studiedWords} words you have studied`,
  }));
}
