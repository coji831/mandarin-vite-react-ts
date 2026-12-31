// @vitest-environment node
/**
 * @file features/review/constants/__tests__/writingSubset.test.ts
 * @description Pins the AC9 writing-subset copy (Epic 35 / Story 35-15, D11).
 * The string is exact: en dash (U+2013) in `1–2`, colon after "Subset",
 * parentheses around the 80 % clause — never reworded.
 */
import { describe, it, expect } from "vitest";
import { WRITING_SUBSET_COPY } from "../writingSubset";

describe("WRITING_SUBSET_COPY (AC9)", () => {
  it("pins the exact Standard HSK writing-subset line", () => {
    expect(WRITING_SUBSET_COPY).toBe(
      "Official HSK 1–2 Writing Subset: 102 chars (80% of study focuses on recognition)",
    );
  });

  it("uses the en dash in 1–2, not a hyphen or em dash", () => {
    expect(WRITING_SUBSET_COPY).toContain("1\u20132");
    expect(WRITING_SUBSET_COPY).not.toContain("1-2");
    expect(WRITING_SUBSET_COPY).not.toContain("1\u20142");
  });
});
