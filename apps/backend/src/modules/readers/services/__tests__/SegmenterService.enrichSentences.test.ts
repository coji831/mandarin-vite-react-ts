/**
 * @file modules/readers/services/__tests__/SegmenterService.enrichSentences.test.ts
 * @description Unit tests for SegmenterService.enrichSentences — the translation field
 * must survive enrichment (Epic 54 / Story 54-1). Segments are empty so no word index
 * is needed: the test covers only the sentence-level mapping.
 */
import { describe, it, expect } from "vitest";
import { SegmenterService } from "../SegmenterService.js";

describe("SegmenterService.enrichSentences translation (Epic 54 / Story 54-1)", () => {
  it("keeps each sentence's translation", () => {
    const service = new SegmenterService();

    const enriched = service.enrichSentences(
      [{ index: 0, text: "我是学生。", translation: "I am a student." }],
      [],
    );

    expect(enriched[0].translation).toBe("I am a student.");
    expect(enriched[0].text).toBe("我是学生。");
  });

  it("sets translation to null when the sentence has none (generated passages)", () => {
    const service = new SegmenterService();

    const enriched = service.enrichSentences([{ index: 0, text: "我是学生。" }], []);

    expect(enriched[0].translation).toBeNull();
  });
});
