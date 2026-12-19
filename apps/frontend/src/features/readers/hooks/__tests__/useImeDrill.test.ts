/**
 * @file hooks/__tests__/useImeDrill.test.ts
 * @description Pure helpers of the IME drill (Epic 40 / Story 40-7): the candidate set
 * (the character plus its homophones, deduplicated, fewer than two is empty) and the
 * passage's drill character (the first single Han character).
 */
import { describe, it, expect } from "vitest";
import { buildImeDrillItem, pickDrillGlyph } from "../useImeDrill";

const SHI = {
  glyph: "是",
  readings: [
    {
      pinyin: "shi",
      tone: 4,
      homophones: [
        { glyph: "事", pinyin: "shi", tone: 4, meaning: null },
        { glyph: "事", pinyin: "shi", tone: 4, meaning: null },
        { glyph: "市", pinyin: "shi", tone: 4, meaning: null },
      ],
    },
  ],
};

describe("buildImeDrillItem", () => {
  it("returns the reading's Pinyin and the character plus its distinct homophones", () => {
    const item = buildImeDrillItem("是", SHI);

    expect(item).not.toBeNull();
    expect(item?.pinyin).toBe("shi");
    expect(item?.tone).toBe(4);
    expect([...(item?.options ?? [])].sort()).toEqual(["事", "市", "是"].sort());
  });

  it("returns the same order for the same character (deterministic)", () => {
    expect(buildImeDrillItem("是", SHI)?.options).toEqual(buildImeDrillItem("是", SHI)?.options);
  });

  it("is null when there are no readings", () => {
    expect(buildImeDrillItem("是", { glyph: "是", readings: [] })).toBeNull();
  });

  it("is null when fewer than two distinct candidates exist", () => {
    const alone = {
      glyph: "是",
      readings: [{ pinyin: "shi", tone: 4, homophones: [] }],
    };
    expect(buildImeDrillItem("是", alone)).toBeNull();
  });
});

describe("pickDrillGlyph", () => {
  it("returns the first single Han character in the passage", () => {
    const sentences = [
      { words: [{ glyph: "我们" }, { glyph: "是" }] },
      { words: [{ glyph: "市" }] },
    ];
    expect(pickDrillGlyph(sentences)).toBe("是");
  });

  it("skips multi-character words and non-Han tokens", () => {
    expect(pickDrillGlyph([{ words: [{ glyph: "我们" }, { glyph: "," }] }])).toBeNull();
  });

  it("is null for a passage with no sentences", () => {
    expect(pickDrillGlyph([])).toBeNull();
  });
});
