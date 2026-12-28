/**
 * @file utils/__tests__/stepLine.test.ts
 * @description The plan-card line, in the wireframe's wording (Epic 51 / Story 51-4).
 */
import { describe, it, expect } from "vitest";
import type { DailyStepList } from "@mandarin/shared-types";
import { planLine } from "../stepLine";

const list = (due: number, fresh: number) =>
  ({
    steps: [
      { kind: "review_due", count: due, estimateMinutes: 8 },
      ...(fresh ? [{ kind: "new_words", count: fresh, estimateMinutes: 4 }] : []),
    ],
  }) as DailyStepList;

describe("planLine", () => {
  it("counts due and new words together for everyday", () => {
    expect(planLine(list(10, 4), "everyday", 0)).toBe(
      "Review 14 words · Read 1 short story · Use 1 word",
    );
    expect(planLine(list(1, 0), "everyday", 0)).toBe(
      "Review 1 word · Read 1 short story · Use 1 word",
    );
  });

  it("names the writing and the passage for HSK", () => {
    expect(planLine(list(14, 0), "hsk", 5)).toBe(
      "Review 14 words · Write 5 characters · Read 1 passage",
    );
    expect(planLine(list(14, 0), "hsk", 0)).toBe("Review 14 words · Read 1 passage");
  });
});
