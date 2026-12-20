/**
 * @file apps/backend/src/modules/retrieval/types/index.ts
 * @description Retrieval seam types (Epic 42 / Story 42-1). Internal to
 * modules/retrieval (D10); consumers reach them through the module barrel.
 */

/** Phase-metadata ranking signal. Ranks and limits content, never locks it (D2). */
export interface PhaseScope {
  /** HSK level of the learner's current scope (Int, matches `hskLevel` columns). */
  hskLevel?: number;
  /** Grammar phase of the learner's current scope (Int, matches `GrammarPattern.phase`). */
  grammarPhase?: number;
}

/** Input to `Retriever.retrieve`. */
export interface RetrievalQuery {
  /** Raw learner-supplied text to match against content. */
  text: string;
  /** Content kind to search: words, grammar patterns, or any. */
  kind: "word" | "grammar" | "any";
  /** Phase-metadata ranking signal. */
  scope: PhaseScope;
  /** Maximum number of hits to return. */
  limit: number;
}

/** Match tier that produced a hit (order: content_id, glyph, pinyin, fuzzy NFKC, BM25). */
export type RetrievalMatchedBy = "content_id" | "glyph" | "pinyin" | "fuzzy_nfkc" | "bm25";

/** One ranked content match. */
export interface RetrievalHit {
  /** Stable content identifier of the matched item. */
  contentId: string;
  /** Content kind of the matched item. */
  kind: string;
  /** Ranking score; higher is a better match. */
  score: number;
  /** Tier that produced this hit. */
  matchedBy: RetrievalMatchedBy;
}

/** Confidence the retriever has in its top hits. */
export type RetrievalConfidence = "high" | "low" | "none";

/** Output of `Retriever.retrieve`. */
export interface RetrievalResult {
  /** Confident hits, ranked best first. */
  hits: RetrievalHit[];
  /** Overall confidence in `hits`. */
  confidence: RetrievalConfidence;
  /** Low-confidence fallback candidates for the learner to choose from. */
  candidates: RetrievalHit[];
}

/** Retrieval seam. `DeterministicRetriever` is the v1 implementation; a hybrid is a new implementation, not a rewrite. */
export interface Retriever {
  retrieve(query: RetrievalQuery): Promise<RetrievalResult>;
}

/** Exact-match tiers that resolve before any fuzzy or BM25 tier (story 42-2). */
export type RetrievalExactTier = Extract<RetrievalMatchedBy, "content_id" | "glyph" | "pinyin">;

/** A word row as the retriever sees it: identifiers, surface forms and every HSK level it is tagged at. */
export interface RetrievalWordCandidate {
  /** `Word.id`. */
  contentId: string;
  /** `Word.simplified`; null when the seed has not populated it. */
  simplified: string | null;
  /** `Word.pinyin` with tone marks; null when absent. */
  pinyin: string | null;
  /** Every `WordHskLevel.hskLevel` tag of the word (a word may sit at several levels). */
  hskLevels: number[];
}

/** A grammar pattern as the retriever sees it: its business key, searchable text and phase. */
export interface RetrievalGrammarCandidate {
  /** `GrammarPattern.content_id`, e.g. "gr_0001". */
  contentId: string;
  /** `GrammarPattern.name`, e.g. "把 (bǎ) disposal construction". */
  name: string;
  /** `GrammarPattern.structure`, e.g. "Subj + 把 + Obj + Verb + Complement". */
  structure: string;
  /** `GrammarPattern.phase` (Int, roadmap placement). Matches `PhaseScope.grammarPhase`. */
  phase: number;
}

/**
 * Data-access seam for the grammar kind. Injected into `DeterministicRetriever` as an optional
 * second source; the Prisma implementation is `GrammarContentRepository`.
 */
export interface RetrievalGrammarContentSource {
  /** The pattern with this `content_id`, or null. */
  findPatternById(contentId: string): Promise<RetrievalGrammarCandidate | null>;
  /** Every grammar pattern, in a stable order (`content_id` asc). Feeds the fuzzy and BM25 tiers. */
  findAllPatterns(): Promise<RetrievalGrammarCandidate[]>;
}

/**
 * Data-access seam for the exact tiers. Injected into `DeterministicRetriever` so the
 * retriever never touches Prisma. The Prisma implementation is `WordContentRepository`.
 */
export interface RetrievalContentSource {
  /** The word with this id, or null. */
  findWordById(id: string): Promise<RetrievalWordCandidate | null>;
  /** Every word whose `simplified` equals the glyph, in a stable order (`id` asc). */
  findWordsByGlyph(glyph: string): Promise<RetrievalWordCandidate[]>;
  /** Every word whose `pinyin` equals the pinyin, in a stable order (`id` asc). */
  findWordsByPinyin(pinyin: string): Promise<RetrievalWordCandidate[]>;
  /** Every word, in a stable order (`id` asc). Feeds the fuzzy and BM25 tiers (story 42-3). */
  findAllWords(): Promise<RetrievalWordCandidate[]>;
}
