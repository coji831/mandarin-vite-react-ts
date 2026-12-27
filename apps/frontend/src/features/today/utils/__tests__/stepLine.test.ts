/**
 * @file utils/__tests__/stepLine.test.ts
 * @description Unit test for the plan-card line of a daily step (Epic 51 / Story 51-4).
 */
import { describe, it, expect } from "vitest";
import { stepLine } from "../stepLine";

describe("stepLine", () => {
  it("names the due words with the plural form", () => {
    expect(stepLine({ kind: "review_due", count: 14, estimateMinutes: 8 })).toBe("Review 14 words");
  });

  it("uses the singular for one due word", () => {
    expect(stepLine({ kind: "review_due", count: 1, estimateMinutes: 8 })).toBe("Review 1 word");
  });

  it("names the new words of the run", () => {
    expect(stepLine({ kind: "new_words", count: 4, estimateMinutes: 4 })).toBe("Learn 4 new words");
  });

  it("uses the singular for one new word", () => {
    expect(stepLine({ kind: "new_words", count: 1, estimateMinutes: 4 })).toBe("Learn 1 new word");
  });
});
