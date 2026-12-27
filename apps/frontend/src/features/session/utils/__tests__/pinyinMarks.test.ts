/**
 * @file features/session/utils/__tests__/pinyinMarks.test.ts
 * @description Unit tests for the tone marks on the run's answer and miss lines (Epic 51 / Story 51-6).
 */
import { describe, it, expect } from "vitest";
import { markPinyin, toneLabel } from "../pinyinMarks";

describe("markPinyin", () => {
  it.each([
    ["hao", 3, "hǎo"], // a takes the mark
    ["mei", 2, "méi"], // no a or e: the last vowel
    ["hen", 1, "hēn"], // e takes the mark
    ["dou", 1, "dōu"], // ou marks the o
    ["lv", 4, "lǜ"], // v is written as ü
  ])("marks %s tone %i as %s", (plain, tone, marked) => {
    expect(markPinyin(plain, tone)).toBe(marked);
  });

  it.each([0, 5])("leaves tone %i unmarked", (tone) => {
    expect(markPinyin("hao", tone)).toBe("hao");
  });
});

describe("toneLabel", () => {
  it("names tones 1 to 4 and treats every other value as neutral", () => {
    expect(toneLabel(3)).toBe("3rd tone");
    expect(toneLabel(0)).toBe("neutral tone");
    expect(toneLabel(5)).toBe("neutral tone");
  });
});
