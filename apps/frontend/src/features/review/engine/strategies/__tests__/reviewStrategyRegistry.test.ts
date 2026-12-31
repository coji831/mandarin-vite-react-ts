// @vitest-environment node
/**
 * @file features/review/engine/strategies/__tests__/reviewStrategyRegistry.test.ts
 * @description Epic 35 / Story 35-3 (AC3) — every canonical `SRS_ITEM_TYPES`
 * member resolves to a strategy, and `word` reuses the existing pinyin step
 * (no new card component).
 */
import { describe, it, expect } from "vitest";
import { SRS_ITEM_TYPES } from "@mandarin/shared-constants";
import { getReviewStrategy, REVIEW_STRATEGIES } from "../reviewStrategyRegistry";
import { pinyinReviewStrategy } from "../PinyinReviewStrategy";
import type { ReviewItem } from "../../../types/review";

describe("reviewStrategyRegistry — canonical SRS item types (Story 35-3)", () => {
  it("resolves every canonical SRS item type to a strategy", () => {
    for (const type of SRS_ITEM_TYPES) {
      expect(REVIEW_STRATEGIES[type], `missing strategy for ${type}`).toBeDefined();
    }
  });

  it("aliases word to the existing pinyin step (no new card)", () => {
    const wordStrategy = getReviewStrategy("word");

    expect(wordStrategy).toBe(pinyinReviewStrategy);
    expect(wordStrategy?.initialStep).toBe("pinyin");
  });

  it("grades a word item's pinyin with the reused pinyin strategy", () => {
    const wordItem: ReviewItem = {
      id: "word-w_00001",
      itemType: "word",
      itemId: "w_00001",
      front: "你好",
      back: "nǐ hǎo — hello",
      character: "你好",
      plainPinyin: "ni hao",
      meaning: "hello",
    };

    expect(
      getReviewStrategy("word")!.evaluate(wordItem, { type: "pinyin", value: "nǐ hǎo" }),
    ).toEqual({ correct: true });
    expect(
      getReviewStrategy("word")!.evaluate(wordItem, { type: "pinyin", value: "ni hao" }),
    ).toEqual({ correct: true });
    expect(getReviewStrategy("word")!.evaluate(wordItem, { type: "pinyin", value: "ni" })).toEqual({
      correct: false,
    });
  });
});
