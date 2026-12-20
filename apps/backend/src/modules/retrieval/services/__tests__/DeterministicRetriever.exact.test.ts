/**
 * @file apps/backend/src/modules/retrieval/services/__tests__/DeterministicRetriever.exact.test.ts
 * @description Exact tiers (content_id, glyph, pinyin, NFKC) and PhaseScope ranking for
 * DeterministicRetriever (Epic 42 / Story 42-2, AC1 and AC2).
 */
import { describe, expect, it } from "vitest";
import { DeterministicRetriever, type RetrievalQuery } from "../../index.js";
import type { RetrievalWordCandidate } from "../../types/index.js";
import { InMemoryWordContentSource } from "./InMemoryWordContentSource.js";

/** Full-width "wo" (U+FF57 U+FF4F). NFKC folds it to ASCII "wo". */
const FULLWIDTH_WO = "\uFF57\uFF4F";

const WORDS: RetrievalWordCandidate[] = [
  { contentId: "w_00001", simplified: "我", pinyin: "wǒ", hskLevels: [1] },
  { contentId: "w_00002", simplified: "我们", pinyin: "wǒmen", hskLevels: [1] },
  { contentId: "w_00003", simplified: "的", pinyin: "de", hskLevels: [1, 3] },
  { contentId: "w_00020", simplified: "喔", pinyin: "wo", hskLevels: [2] },
  { contentId: "w_00010", simplified: "行", pinyin: "xíng", hskLevels: [1] },
  { contentId: "w_00011", simplified: "行", pinyin: "háng", hskLevels: [4] },
];

function queryFor(text: string, overrides: Partial<RetrievalQuery> = {}): RetrievalQuery {
  return { text, kind: "any", scope: {}, limit: 5, ...overrides };
}

describe("DeterministicRetriever exact tiers", () => {
  it("resolves a content_id hit and stops before the glyph tier", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("w_00002"));

    expect(result.hits).toEqual([
      { contentId: "w_00002", kind: "word", score: 1, matchedBy: "content_id" },
    ]);
    expect(result.confidence).toBe("high");
    expect(source.lookups).toEqual(["id"]);
  });

  it("resolves a glyph hit after the content_id tier misses", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("我"));

    expect(result.hits.map((hit) => [hit.contentId, hit.matchedBy])).toEqual([
      ["w_00001", "glyph"],
    ]);
    expect(source.lookups).toEqual(["id", "glyph"]);
  });

  it("resolves a pinyin hit after the glyph tier misses", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("wǒmen"));

    expect(result.hits.map((hit) => [hit.contentId, hit.matchedBy])).toEqual([
      ["w_00002", "pinyin"],
    ]);
    expect(source.lookups).toEqual(["id", "glyph", "pinyin"]);
  });

  it("resolves an NFKC-normalised exact match with matchedBy fuzzy_nfkc", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor(FULLWIDTH_WO));

    expect(result.hits.map((hit) => [hit.contentId, hit.matchedBy])).toEqual([
      ["w_00020", "fuzzy_nfkc"],
    ]);
    expect(source.lookups).toEqual(["id", "glyph", "pinyin", "id", "glyph", "pinyin"]);
  });

  it("does not run a second NFKC pass when the text is already normalised", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("zzz"));

    expect(result).toEqual({ hits: [], confidence: "none", candidates: [] });
    expect(source.lookups).toEqual(["id", "glyph", "pinyin", "all"]);
  });

  it("returns none without touching the source for blank text, a zero limit or grammar kind", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const retriever = new DeterministicRetriever(source);

    expect((await retriever.retrieve(queryFor(""))).confidence).toBe("none");
    expect((await retriever.retrieve(queryFor("我", { limit: 0 }))).confidence).toBe("none");
    expect((await retriever.retrieve(queryFor("我", { kind: "grammar" }))).confidence).toBe("none");
    expect(source.lookups).toEqual([]);
  });
});

describe("DeterministicRetriever PhaseScope ranking", () => {
  it("ranks an in-scope hit above an out-of-scope hit with the same tier", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(
      queryFor("行", { scope: { hskLevel: 1 } }),
    );

    expect(result.hits.map((hit) => hit.contentId)).toEqual(["w_00010", "w_00011"]);
    expect(result.hits[0].score).toBeGreaterThan(result.hits[1].score);
  });

  it("still returns the out-of-scope hit; scope never removes it", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(
      queryFor("行", { scope: { hskLevel: 1 } }),
    );

    expect(result.hits.map((hit) => hit.contentId)).toContain("w_00011");
    expect(result.confidence).toBe("high");
  });

  it("matches a word tagged at several HSK levels against any of them", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(
      queryFor("的", { scope: { hskLevel: 3 } }),
    );

    expect(result.hits).toEqual([
      { contentId: "w_00003", kind: "word", score: 0.9, matchedBy: "glyph" },
    ]);
  });

  it("orders equal-tier hits by content id when no scope is given", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(queryFor("行", { scope: {} }));

    expect(result.hits.map((hit) => hit.contentId)).toEqual(["w_00010", "w_00011"]);
    expect(result.hits[0].score).toBe(result.hits[1].score);
  });

  it("applies the limit after ranking, so an out-of-scope hit is dropped only by the limit", async () => {
    const source = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(source).retrieve(
      queryFor("行", { scope: { hskLevel: 1 }, limit: 1 }),
    );

    expect(result.hits.map((hit) => hit.contentId)).toEqual(["w_00010"]);
  });
});
