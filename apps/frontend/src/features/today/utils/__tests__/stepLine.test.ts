// @vitest-environment node
/**
 * @file utils/__tests__/stepLine.test.ts
 * @description The plan-card line, in the wireframe's wording (Epic 51 / Story 51-4). The read clause and the review part
 *   follow the steps the list really has (Epic 54 / Story 54-6): "Read 1 short story" only with a read step, "Review N
 *   words" only with a word step, and word counts never include the read step.
 */
import { describe, it, expect } from "vitest";
import type { DailyStepList } from "@mandarin/shared-types";
import { planLine, runWordCount } from "../stepLine";

const list = (due: number, fresh: number, read = false) =>
  ({
    steps: [
      ...(due ? [{ kind: "review_due", count: due, estimateMinutes: 8 }] : []),
      ...(fresh ? [{ kind: "new_words", count: fresh, estimateMinutes: 4 }] : []),
      ...(read ? [{ kind: "read", count: 1, estimateMinutes: 3 }] : []),
    ],
  }) as DailyStepList;

describe("planLine", () => {
  it("counts due and new words together for everyday, with the read clause when a read step exists", () => {
    expect(planLine(list(10, 4, true), "everyday", 0)).toBe(
      "Review 14 words · Read 1 short story · Use 1 word",
    );
    expect(planLine(list(1, 0, true), "everyday", 0)).toBe(
      "Review 1 word · Read 1 short story · Use 1 word",
    );
  });

  it("leaves the read clause out when the run has no read step", () => {
    expect(planLine(list(10, 4), "everyday", 0)).toBe("Review 14 words · Use 1 word");
  });

  it("names the writing and the passage for HSK", () => {
    expect(planLine(list(14, 0, true), "hsk", 5)).toBe(
      "Review 14 words · Write 5 characters · Read 1 passage",
    );
    expect(planLine(list(14, 0), "hsk", 0)).toBe("Review 14 words");
  });

  it("has no review part with nothing to review (a read-only run)", () => {
    expect(planLine(list(0, 0, true), "everyday", 0)).toBe("Read 1 short story · Use 1 word");
  });
});

describe("runWordCount", () => {
  it("sums only the review and new-word steps, never the read step", () => {
    expect(runWordCount(list(10, 4, true))).toBe(14);
    expect(runWordCount(list(0, 0, true))).toBe(0);
  });
});
