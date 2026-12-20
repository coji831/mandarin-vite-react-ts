/**
 * @file apps/backend/src/modules/retrieval/services/__tests__/DeterministicRetriever.fallback.test.ts
 * @description Fuzzy (NFKC edit distance) and BM25 tiers, and the low-confidence candidate
 * fallback for DeterministicRetriever (Epic 42 / Story 42-3, AC1 and AC2). Retrieval never
 * declines: a weak match returns candidates with confidence "low"; "none" only when nothing matches.
 */
import { describe, expect, it } from "vitest";
import { DeterministicRetriever, type RetrievalQuery } from "../../index.js";
import type { RetrievalWordCandidate } from "../../types/index.js";
import { InMemoryWordContentSource } from "./InMemoryWordContentSource.js";

const WORDS: RetrievalWordCandidate[] = [
  { contentId: "w_00001", simplified: "我", pinyin: "wǒ", hskLevels: [1] },
  { contentId: "w_00002", simplified: "我们", pinyin: "wǒmen", hskLevels: [1] },
  { contentId: "w_00030", simplified: "汉字学习", pinyin: "hànzì xuéxí", hskLevels: [2] },
  { contentId: "w_00040", simplified: null, pinyin: "", hskLevels: [1] },
];

function queryFor(text: string, overrides: Partial<RetrievalQuery> = {}): RetrievalQuery {
  return { text, kind: "any", scope: {}, limit: 5, ...overrides };
}

describe("DeterministicRetriever fuzzy tier", () => {
  it("returns a high-confidence fuzzy_nfkc hit when a near-exact pinyin is one edit away", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("hànzì xuéxíx"));

    expect(result.confidence).toBe("high");
    expect(result.candidates).toEqual([]);
    expect(result.hits).toHaveLength(1);
    expect(result.hits[0].contentId).toBe("w_00030");
    expect(result.hits[0].matchedBy).toBe("fuzzy_nfkc");
    expect(result.hits[0].score).toBeCloseTo(0.7 * (11 / 12), 10);
    expect(source.lookups).toEqual(["id", "glyph", "pinyin", "all"]);
  });

  it("scales an out-of-scope fuzzy hit down without changing its high confidence", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(
      queryFor("hànzì xuéxíx", { scope: { hskLevel: 1 } }),
    );

    expect(result.confidence).toBe("high");
    expect(result.hits[0].score).toBeCloseTo(0.5 * 0.7 * (11 / 12), 10);
  });
});

describe("DeterministicRetriever low-confidence candidate fallback", () => {
  it("returns a misspelled query as low-confidence candidates, never a decline", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("wǒmne"));

    expect(result.confidence).toBe("low");
    expect(result.hits).toEqual([]);
    expect(result.candidates.map((hit) => [hit.contentId, hit.matchedBy])).toEqual([
      ["w_00002", "fuzzy_nfkc"],
    ]);
    expect(result.candidates[0].score).toBeCloseTo(0.7 * (3 / 5), 10);
  });

  it("caps low-confidence candidates at the limit", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(
      queryFor("wǒmne", { limit: 1 }),
    );

    expect(result.candidates).toHaveLength(1);
  });
});

describe("DeterministicRetriever BM25 tier", () => {
  it("falls back to BM25 when no fuzzy word is close, and returns shared-character candidates", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("吃我们学习饭店"));

    expect(result.confidence).toBe("low");
    expect(result.hits).toEqual([]);
    const ids = result.candidates.map((hit) => hit.contentId);
    expect(ids).toEqual(expect.arrayContaining(["w_00001", "w_00002", "w_00030"]));
    expect(result.candidates.every((hit) => hit.matchedBy === "bm25")).toBe(true);
    expect(source.lookups).toEqual(["id", "glyph", "pinyin", "all"]);
  });

  it("ranks the word that shares the most query terms first", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("吃我们学习饭店"));

    expect(result.candidates[0].contentId).toBe("w_00002");
  });
});

describe("DeterministicRetriever none", () => {
  it("returns none with an empty candidate list when no content matches", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("zzz"));

    expect(result).toEqual({ hits: [], confidence: "none", candidates: [] });
    expect(source.lookups).toEqual(["id", "glyph", "pinyin", "all"]);
  });

  it("returns none for a query with no lexical tokens", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("!!!"));

    expect(result).toEqual({ hits: [], confidence: "none", candidates: [] });
  });

  it("ignores words with missing or empty fields instead of matching them", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("q"));

    expect(result).toEqual({ hits: [], confidence: "none", candidates: [] });
  });
});
