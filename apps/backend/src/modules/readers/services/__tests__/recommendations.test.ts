/**
 * @file apps/backend/src/modules/readers/services/__tests__/recommendations.test.ts
 * @description Unit tests for the pure passage ranker (Epic 39 / Story 39-6): share
 * ranking, zero-overlap exclusion, the three-item cap, the reason string, Hanzi-only
 * tokens and stable ties.
 */
import { describe, it, expect } from "vitest";
import {
  RECOMMENDATION_LIMIT,
  hanziTokenWordIds,
  rankRecommendations,
} from "../recommendations.js";
import type { WordSegment } from "../../types/readers.js";

/** A studied-set key set, built the way `getStudiedSet` builds it. */
const studied = (...wordIds: string[]): ReadonlySet<string> =>
  new Set(wordIds.map((id) => `word:${id}`));

describe("rankRecommendations (Epic 39 / Story 39-6)", () => {
  it("ranks passages by the share of their tokens in the studied set, highest first", () => {
    // p-half: 2 of 4 tokens studied (0.5). p-third: 1 of 3 (0.333). p-full: 3 of 3 (1).
    const result = rankRecommendations(
      [
        { passageId: "p-third", tokenWordIds: ["a", "x", "y"] },
        { passageId: "p-half", tokenWordIds: ["a", "b", "x", "y"] },
        { passageId: "p-full", tokenWordIds: ["a", "b", "c"] },
      ],
      studied("a", "b", "c"),
    );

    expect(result.map((r) => r.passageId)).toEqual(["p-full", "p-half", "p-third"]);
  });

  it("excludes a passage with zero overlap", () => {
    const result = rankRecommendations(
      [
        { passageId: "overlap", tokenWordIds: ["a", "x"] },
        { passageId: "none", tokenWordIds: ["x", "y"] },
      ],
      studied("a"),
    );

    expect(result.map((r) => r.passageId)).toEqual(["overlap"]);
  });

  it("returns at most three recommendations", () => {
    expect(RECOMMENDATION_LIMIT).toBe(3);

    const candidates = ["p1", "p2", "p3", "p4", "p5"].map((passageId, index) => ({
      passageId,
      tokenWordIds: ["a", ...Array.from({ length: index + 1 }, () => "x")],
    }));
    const result = rankRecommendations(candidates, studied("a"));

    expect(result).toHaveLength(3);
    expect(result.map((r) => r.passageId)).toEqual(["p1", "p2", "p3"]);
  });

  it("states the reason as the count of distinct studied words used", () => {
    // Three studied tokens, two distinct words: "Uses 2 words you have studied".
    const result = rankRecommendations(
      [{ passageId: "p1", tokenWordIds: ["a", "a", "b", "x"] }],
      studied("a", "b"),
    );

    expect(result).toEqual([{ passageId: "p1", reason: "Uses 2 words you have studied" }]);
  });

  it("counts a token with no word, and a word that is not studied, as not overlapping", () => {
    const result = rankRecommendations(
      [{ passageId: "p1", tokenWordIds: [null, "unstudied", "a"] }],
      studied("a"),
    );

    expect(result).toEqual([{ passageId: "p1", reason: "Uses 1 words you have studied" }]);
  });

  it("returns an empty list when nothing overlaps or there are no candidates", () => {
    expect(rankRecommendations([], studied("a"))).toEqual([]);
    expect(rankRecommendations([{ passageId: "p1", tokenWordIds: ["x"] }], studied("a"))).toEqual(
      [],
    );
  });

  it("skips a passage with no tokens rather than dividing by zero", () => {
    expect(rankRecommendations([{ passageId: "empty", tokenWordIds: [] }], studied("a"))).toEqual(
      [],
    );
  });

  it("keeps the input order for equal shares (stable ties)", () => {
    const result = rankRecommendations(
      [
        { passageId: "first", tokenWordIds: ["a", "x"] },
        { passageId: "second", tokenWordIds: ["a", "y"] },
      ],
      studied("a"),
    );

    expect(result.map((r) => r.passageId)).toEqual(["first", "second"]);
  });
});

describe("hanziTokenWordIds (Epic 39 / Story 39-6)", () => {
  it("keeps Hanzi tokens in reading order and drops punctuation and Latin runs", () => {
    const segments: WordSegment[] = [
      { text: "你好", wordId: "w-hello", start: 0, end: 2 },
      { text: "，", wordId: null, start: 2, end: 3 },
      { text: "我", wordId: null, start: 3, end: 4 },
      { text: "HSK", wordId: null, start: 4, end: 7 },
      { text: "学", wordId: "w-study", start: 7, end: 8 },
    ];

    expect(hanziTokenWordIds(segments)).toEqual(["w-hello", null, "w-study"]);
  });
});
