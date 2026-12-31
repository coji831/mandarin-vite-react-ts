// @vitest-environment node
/**
 * @file features/session/utils/__tests__/writeStep.test.ts
 * @description The write step is due only for a signed-in learner and a character in the writing subset (decided,
 *   question 8); an exact stroke count is "got_it", any other count "needs_practice" (Epic 51 / Story 51-7).
 */
import { describe, it, expect } from "vitest";
import type { ReviewItem } from "../../../review/types";
import { isWriteDue, writeSelfGrade } from "../writeStep";

const base: ReviewItem = {
  id: "w1",
  itemType: "word",
  itemId: "大",
  front: "dà",
  back: "big",
  plainPinyin: "da",
};

describe("isWriteDue", () => {
  it("is due for a signed-in item whose character is in the writing subset", () => {
    expect(isWriteDue({ ...base, character: "大" }, true)).toBe(true);
  });

  it("is skipped for a character outside the writing subset", () => {
    expect(isWriteDue({ ...base, character: "你好" }, true)).toBe(false);
  });

  it("is skipped when the item has no character", () => {
    expect(isWriteDue(base, true)).toBe(false);
  });

  it("is skipped for a guest, whose handwriting rating is not authenticated", () => {
    expect(isWriteDue({ ...base, character: "大" }, false)).toBe(false);
  });
});

describe("writeSelfGrade", () => {
  it("is got_it only when the strokes written match the stroke total", () => {
    expect(writeSelfGrade(9, 9)).toBe("got_it");
  });

  it("is needs_practice for a short or an extra stroke", () => {
    expect(writeSelfGrade(8, 9)).toBe("needs_practice");
    expect(writeSelfGrade(10, 9)).toBe("needs_practice");
  });
});
