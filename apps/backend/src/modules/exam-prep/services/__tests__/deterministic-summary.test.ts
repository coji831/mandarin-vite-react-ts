/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/deterministic-summary.test.ts
 * @description Story 46-8: the template summary reads the score and the shared pass line.
 */
import { describe, it, expect } from "vitest";
import { deterministicSummary } from "../deterministic-summary.js";
import type { MockScore } from "../../types/index.js";

function scoreOf(correct: number, total: number): MockScore {
  return {
    mockId: "m",
    level: 1,
    part: "reading",
    seed: 1,
    total,
    correct,
    unanswered: 0,
    scaledScore: total === 0 ? 0 : Math.round((correct / total) * 100),
    results: [],
  };
}

describe("deterministicSummary (Story 46-8)", () => {
  it("states a pass and the missed count", () => {
    expect(deterministicSummary(scoreOf(15, 20))).toBe(
      "HSK 1 reading: 15 of 20 correct (75%). This is above the 60% pass line. Review the 5 missed items next.",
    );
  });

  it("states below the pass line and a singular missed item", () => {
    expect(deterministicSummary(scoreOf(5, 20))).toContain("below the 60% pass line");
    expect(deterministicSummary(scoreOf(19, 20))).toContain("Review the 1 missed item next.");
  });

  it("handles a perfect score and an empty mock", () => {
    expect(deterministicSummary(scoreOf(20, 20))).toContain("Every answer was correct");
    expect(deterministicSummary(scoreOf(0, 0))).toBe("HSK 1 reading: no questions were scored.");
  });
});
