// @vitest-environment node
/**
 * @file utils/__tests__/sentenceUnits.test.ts
 * @description Punctuation stays with the word before it and is never a unit of its own (Epic 54 / Story 54-3).
 */
import { describe, expect, it } from "vitest";
import { groupSentenceUnits } from "../sentenceUnits";

const SENTENCE = {
  words: [{ glyph: "你" }, { glyph: "好" }, { glyph: "吗" }, { glyph: "？" }],
};

describe("groupSentenceUnits", () => {
  it("attaches punctuation to the word before it so it cannot wrap alone", () => {
    const units = groupSentenceUnits(SENTENCE.words);
    expect(units).toEqual([
      { kind: "word", glyph: "你", tail: "" },
      { kind: "word", glyph: "好", tail: "" },
      { kind: "word", glyph: "吗", tail: "？" },
    ]);
  });

  it("keeps leading punctuation as its own unit when no word comes before it", () => {
    const units = groupSentenceUnits([{ glyph: "“" }, { glyph: "好" }]);
    expect(units).toEqual([
      { kind: "punct", text: "“" },
      { kind: "word", glyph: "好", tail: "" },
    ]);
  });
});
