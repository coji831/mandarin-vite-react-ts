/**
 * Epic 38 / Story 38-1 - StudyQueueItem type contract.
 * `responseWindowMs` and `replayAllowed` are additive optionals; the
 * standard_hsk item shape stays valid without them.
 */
import { describe, expect, expectTypeOf, it } from "vitest";
import type { StudyQueueItem } from "../types";

const base: StudyQueueItem = {
  key: "word:1:listening",
  itemType: "word",
  itemId: "1",
  skillDimension: null,
  skillMode: "listening_speaking",
  kind: "word_recognition",
  hskLevel: 1,
  front: "你好",
  back: "hello",
};

describe("StudyQueueItem fast casual fields (Story 38-1)", () => {
  it("types the new fields as optional", () => {
    expectTypeOf<StudyQueueItem["responseWindowMs"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<StudyQueueItem["replayAllowed"]>().toEqualTypeOf<boolean | undefined>();
  });

  it("keeps the standard_hsk shape valid without the new fields", () => {
    expect(base.responseWindowMs).toBeUndefined();
    expect(base.replayAllowed).toBeUndefined();
    const fast: StudyQueueItem = { ...base, responseWindowMs: 5000, replayAllowed: true };
    expect(fast.responseWindowMs).toBe(5000);
  });
});
