/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/deterministic-summary.test.ts
 * @description Story 46-8 (epic 55): the template summary reads the whole mock's score, its per-part split and the shared pass line.
 */
import { describe, it, expect } from "vitest";
import { deterministicSummary } from "../deterministic-summary.js";
import type { MockScore } from "../../types/index.js";

/** A 40-item mock with `correct` right: listening fills first (20 items), then reading. */
function scoreOf(correct: number): MockScore {
  const listening = Math.min(correct, 20);
  return {
    mockId: "m",
    level: 1,
    seed: 1,
    total: 40,
    correct,
    unanswered: 0,
    scaledScore: Math.round((correct / 40) * 100),
    parts: [
      { part: "listening", correct: listening, total: 20 },
      { part: "reading", correct: correct - listening, total: 20 },
    ],
    results: [],
  };
}

describe("deterministicSummary (Story 46-8, epic 55)", () => {
  it("states the result, the per-part split, a pass and the missed count", () => {
    expect(deterministicSummary(scoreOf(30))).toBe(
      "HSK 1 mock: 30 of 40 correct (75%). Listening 20 of 20, Reading 10 of 20. This is above the 60% pass line. Review the 10 missed items next.",
    );
  });

  it("states below the pass line and a singular missed item", () => {
    expect(deterministicSummary(scoreOf(8))).toContain("below the 60% pass line");
    expect(deterministicSummary(scoreOf(39))).toContain("Review the 1 missed item next.");
  });

  it("handles a perfect score and an empty mock", () => {
    expect(deterministicSummary(scoreOf(40))).toContain("Every answer was correct");
    const empty: MockScore = {
      mockId: "m",
      level: 1,
      seed: 1,
      total: 0,
      correct: 0,
      unanswered: 0,
      scaledScore: 0,
      parts: [],
      results: [],
    };
    expect(deterministicSummary(empty)).toBe("HSK 1 mock: no questions were scored.");
  });
});
