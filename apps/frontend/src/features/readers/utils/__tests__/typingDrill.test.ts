// @vitest-environment node
/**
 * @file utils/__tests__/typingDrill.test.ts
 * @description Unit tests for pickTypingWords (Epic 54 / Story 54-5): Hanzi only, a word needs
 * its pinyin, each word once, unknown words first in text order, and the ten-word limit.
 */
import { describe, it, expect } from "vitest";
import type { PassageDetailApiResponse, WordApiResponse } from "../../types/api";
import { pickTypingWords, TYPING_WORD_LIMIT } from "../typingDrill";

function word(glyph: string, options: Partial<WordApiResponse> = {}): WordApiResponse {
  return { glyph, wordId: null, hskLevel: 1, pinyin: "pīnyīn", isKnown: false, ...options };
}

function text(id: string, words: WordApiResponse[]): PassageDetailApiResponse {
  return {
    id,
    title: id,
    hskLevel: 1,
    sentences: [{ index: 0, text: "", words }],
  };
}

describe("pickTypingWords", () => {
  it("returns no words for no texts", () => {
    expect(pickTypingWords([])).toEqual([]);
  });

  it("keeps Hanzi words and drops punctuation and Latin text", () => {
    const words = pickTypingWords([
      text("a", [word("，", { pinyin: "," }), word("OK"), word("你")]),
    ]);
    expect(words).toEqual([{ glyph: "你", pinyin: "pīnyīn" }]);
  });

  it("skips a word whose text gives no pinyin", () => {
    const words = pickTypingWords([text("a", [word("你", { pinyin: undefined }), word("好")])]);
    expect(words.map((w) => w.glyph)).toEqual(["好"]);
  });

  it("shows each word once, from its first appearance", () => {
    const words = pickTypingWords([
      text("a", [word("你", { pinyin: "nǐ" })]),
      text("b", [word("你", { pinyin: "nǐ" })]),
    ]);
    expect(words).toEqual([{ glyph: "你", pinyin: "nǐ" }]);
  });

  it("puts unknown words first and keeps text order within each group", () => {
    const words = pickTypingWords([
      text("a", [word("的", { isKnown: true }), word("喝"), word("吃", { isKnown: true })]),
      text("b", [word("喜欢")]),
    ]);
    expect(words.map((w) => w.glyph)).toEqual(["喝", "喜欢", "的", "吃"]);
  });

  it("caps the drill at ten words", () => {
    const many = Array.from({ length: 14 }, (_, i) => word(String.fromCharCode(0x4e00 + i)));
    const words = pickTypingWords([text("a", many)]);
    expect(words).toHaveLength(TYPING_WORD_LIMIT);
    expect(TYPING_WORD_LIMIT).toBe(10);
  });

  it("honours an explicit limit", () => {
    const words = pickTypingWords([text("a", [word("你"), word("好"), word("吗")])], 2);
    expect(words.map((w) => w.glyph)).toEqual(["你", "好"]);
  });
});
