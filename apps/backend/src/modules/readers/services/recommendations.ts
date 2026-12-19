/**
 * @file apps/backend/src/modules/readers/services/recommendations.ts
 * @description Pure rule-and-score passage recommendations (Epic 39 / Story 39-6).
 *
 * A passage scores by the share of its Hanzi tokens whose word is in the caller's
 * studied set (`getStudiedSet`, owned by Epic 35; this module declares no studied
 * rule of its own). Passages with zero overlap are dropped, the rest are ranked by
 * share and at most `RECOMMENDATION_LIMIT` are returned. No LLM, no embedding. No
 * Prisma, no request object, no I/O.
 */
import type { PassageRecommendation, WordSegment } from "../types/readers.js";
import { isWordGlyph } from "./wordLookup.js";

/** Most recommendations a caller ever receives. */
export const RECOMMENDATION_LIMIT = 3;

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
