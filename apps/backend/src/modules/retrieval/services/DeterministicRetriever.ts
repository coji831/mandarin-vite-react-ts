/**
 * @file apps/backend/src/modules/retrieval/services/DeterministicRetriever.ts
 * @description Deterministic retriever (Epic 42 / Stories 42-2 and 42-3). Resolves the
 * exact tiers in order: content_id, glyph, pinyin, then an NFKC-normalised exact match
 * (matchedBy "fuzzy_nfkc"). When none hits, it runs an NFKC-normalised edit-distance
 * fuzzy tier (matchedBy "fuzzy_nfkc"), then a BM25 tier (matchedBy "bm25").
 *
 * Confidence reflects match quality only. A hit whose best quality reaches
 * `CONFIDENCE_THRESHOLD` is returned as `high` with `hits`. Otherwise the result is
 * `low`: `hits` is empty and the ranked matches are returned as `candidates`. The result
 * is `none` only when no tier matched at all. Retrieval never declines or redirects.
 *
 * PhaseScope is a ranking signal only: an out-of-scope match is ranked lower and is never
 * removed (D2), and it does not change confidence.
 */
import type {
  PhaseScope,
  RetrievalContentSource,
  RetrievalExactTier,
  RetrievalHit,
  RetrievalMatchedBy,
  RetrievalQuery,
  RetrievalResult,
  RetrievalWordCandidate,
  Retriever,
} from "../types/index.js";

/** Base quality per tier. Exact tiers keep their scores; fuzzy and BM25 scale below their base. */
const TIER_SCORE: Record<RetrievalMatchedBy, number> = {
  content_id: 1,
  glyph: 0.9,
  pinyin: 0.8,
  fuzzy_nfkc: 0.7,
  bm25: 0.5,
};

/** Multiplier for a hit outside the PhaseScope. Ranks lower; never removes the hit. */
const OUT_OF_SCOPE_FACTOR = 0.5;

/**
 * Best match quality at or above which the result is `high`. The BM25 base (0.5) is below
 * it by design: lexical overlap alone is never confident, so BM25 hits return as candidates.
 */
const CONFIDENCE_THRESHOLD = 0.6;

/** Minimum NFKC-folded similarity (1 - editDistance / longerLength) for a fuzzy candidate. */
const FUZZY_MIN_SIMILARITY = 0.5;

/** BM25 term-frequency saturation and length normalisation. */
const BM25_K1 = 1.2;
const BM25_B = 0.75;

/** A Han character alone, or a run of letters, marks and digits (pinyin with tone marks included). */
const TOKEN_PATTERN = /\p{Script=Han}|[\p{L}\p{M}\p{N}]+/gu;

/** Content kind this retriever serves. Grammar has no source yet. */
const WORD_KIND = "word";

interface TierMatch {
  matchedBy: RetrievalExactTier;
  candidates: RetrievalWordCandidate[];
}

/** One candidate that matched a tier, with its match quality before PhaseScope. */
interface ScoredMatch {
  candidate: RetrievalWordCandidate;
  matchedBy: RetrievalMatchedBy;
  /** Match quality in (0, 1]; excludes PhaseScope. */
  quality: number;
}

/** Locale-free code-unit order, so equal scores always sort the same way on every host. */
function compareIds(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function emptyResult(): RetrievalResult {
  return { hits: [], confidence: "none", candidates: [] };
}

/**
 * True when the word is inside the learner's scope. Only `hskLevel` applies to words;
 * `grammarPhase` describes grammar patterns and is ignored for word candidates.
 */
function isInScope(candidate: RetrievalWordCandidate, scope: PhaseScope): boolean {
  if (scope.hskLevel === undefined) return true;
  return candidate.hskLevels.includes(scope.hskLevel);
}

/** NFKC then lowercase: the single folding applied to both the query and every compared field. */
function fold(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

/** Two-row Levenshtein distance over code points, so Han characters count as one unit each. */
function editDistance(a: readonly string[], b: readonly string[]): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}

/** 1 - distance / longer length. Lengths are at least 1 by construction (the query is non-empty). */
function similarity(a: readonly string[], b: readonly string[]): number {
  const longer = Math.max(a.length, b.length, 1);
  return 1 - editDistance(a, b) / longer;
}

/** Lexical tokens: each Han character, and each run of letters, marks or digits. */
function tokenise(text: string): string[] {
  return fold(text).match(TOKEN_PATTERN) ?? [];
}

export class DeterministicRetriever implements Retriever {
  private readonly source: RetrievalContentSource;

  constructor(source: RetrievalContentSource) {
    this.source = source;
  }

  async retrieve(query: RetrievalQuery): Promise<RetrievalResult> {
    if (query.text.length === 0 || query.limit <= 0 || query.kind === "grammar") {
      return emptyResult();
    }

    const exact = await this.matchExactTiers(query.text);
    if (exact !== null) {
      return this.toResult(
        exact.candidates.map((candidate) => ({
          candidate,
          matchedBy: exact.matchedBy,
          quality: TIER_SCORE[exact.matchedBy],
        })),
        query,
      );
    }

    const normalised = query.text.normalize("NFKC");
    if (normalised !== query.text) {
      const nfkc = await this.matchExactTiers(normalised);
      if (nfkc !== null) {
        return this.toResult(
          nfkc.candidates.map((candidate) => ({
            candidate,
            matchedBy: "fuzzy_nfkc",
            quality: TIER_SCORE.fuzzy_nfkc,
          })),
          query,
        );
      }
    }

    const corpus = await this.source.findAllWords();

    const fuzzy = this.matchFuzzy(normalised, corpus);
    if (fuzzy.length > 0) {
      return this.toResult(fuzzy, query);
    }

    return this.toResult(this.matchBm25(query.text, corpus), query);
  }

  /** content_id, then glyph, then pinyin. Returns the first tier with any candidate, else null. */
  private async matchExactTiers(text: string): Promise<TierMatch | null> {
    const byId = await this.source.findWordById(text);
    if (byId !== null) {
      return { matchedBy: "content_id", candidates: [byId] };
    }

    const byGlyph = await this.source.findWordsByGlyph(text);
    if (byGlyph.length > 0) {
      return { matchedBy: "glyph", candidates: byGlyph };
    }

    const byPinyin = await this.source.findWordsByPinyin(text);
    if (byPinyin.length > 0) {
      return { matchedBy: "pinyin", candidates: byPinyin };
    }

    return null;
  }

  /**
   * NFKC-folded edit-distance match against each word's simplified form and pinyin. A word
   * matches on its best field and only when that similarity reaches FUZZY_MIN_SIMILARITY.
   */
  private matchFuzzy(normalised: string, corpus: readonly RetrievalWordCandidate[]): ScoredMatch[] {
    const queryChars = Array.from(fold(normalised));
    const matches: ScoredMatch[] = [];

    for (const candidate of corpus) {
      const fields = [candidate.simplified, candidate.pinyin].filter(
        (field): field is string => field !== null && field.length > 0,
      );
      const best = fields.reduce(
        (top, field) => Math.max(top, similarity(queryChars, Array.from(fold(field)))),
        0,
      );
      if (best >= FUZZY_MIN_SIMILARITY) {
        matches.push({
          candidate,
          matchedBy: "fuzzy_nfkc",
          quality: TIER_SCORE.fuzzy_nfkc * best,
        });
      }
    }

    return matches;
  }

  /**
   * BM25 over each word's tokens (simplified characters plus pinyin syllables). Quality is the
   * BM25 base scaled by the score relative to the best-scoring word, so the top word has
   * quality TIER_SCORE.bm25.
   */
  private matchBm25(text: string, corpus: readonly RetrievalWordCandidate[]): ScoredMatch[] {
    const queryTerms = [...new Set(tokenise(text))];
    if (queryTerms.length === 0) return [];

    const documents = corpus.map((candidate) => ({
      candidate,
      tokens: tokenise([candidate.simplified ?? "", candidate.pinyin ?? ""].join(" ")),
    }));
    const documentCount = documents.length;
    const averageLength =
      documents.reduce((total, document) => total + document.tokens.length, 0) /
      Math.max(documentCount, 1);

    /** Documents containing each query term, aligned with `queryTerms` by index. */
    const documentFrequency = queryTerms.map(
      (term) => documents.filter((document) => document.tokens.includes(term)).length,
    );

    const scores = documents.map((document) => {
      let score = 0;
      for (let termIndex = 0; termIndex < queryTerms.length; termIndex++) {
        const termFrequency = document.tokens.filter(
          (token) => token === queryTerms[termIndex],
        ).length;
        if (termFrequency === 0) continue;
        const df = documentFrequency[termIndex];
        const idf = Math.log(1 + (documentCount - df + 0.5) / (df + 0.5));
        const lengthNorm = 1 - BM25_B + BM25_B * (document.tokens.length / averageLength);
        score += (idf * termFrequency * (BM25_K1 + 1)) / (termFrequency + BM25_K1 * lengthNorm);
      }
      return score;
    });

    const bestScore = scores.reduce((top, score) => Math.max(top, score), 0);
    const matches: ScoredMatch[] = [];
    documents.forEach((document, index) => {
      const score = scores[index];
      if (score > 0) {
        matches.push({
          candidate: document.candidate,
          matchedBy: "bm25",
          quality: TIER_SCORE.bm25 * (score / bestScore),
        });
      }
    });
    return matches;
  }

  /**
   * Ranks the matches (in-scope first, then by id), applies the limit, and sets confidence
   * from the best quality. Empty matches give `none`; a best quality below the threshold
   * gives `low` with candidates and no hits.
   */
  private toResult(matches: ScoredMatch[], query: RetrievalQuery): RetrievalResult {
    if (matches.length === 0) {
      return emptyResult();
    }

    const ranked: RetrievalHit[] = matches
      .map((match) => {
        const scopeFactor = isInScope(match.candidate, query.scope) ? 1 : OUT_OF_SCOPE_FACTOR;
        return {
          contentId: match.candidate.contentId,
          kind: WORD_KIND,
          score: match.quality * scopeFactor,
          matchedBy: match.matchedBy,
        };
      })
      .sort((a, b) => b.score - a.score || compareIds(a.contentId, b.contentId))
      .slice(0, query.limit);

    const bestQuality = matches.reduce((top, match) => Math.max(top, match.quality), 0);
    if (bestQuality >= CONFIDENCE_THRESHOLD) {
      return { hits: ranked, confidence: "high", candidates: [] };
    }
    return { hits: [], confidence: "low", candidates: ranked };
  }
}
