// @vitest-environment node
/**
 * @file features/session/utils/__tests__/pinyinMarks.test.ts
 * @description Reading stored pinyin: numbered or marked syllables to tone marks and tone names.
 */
import { describe, expect, it } from "vitest";
import { readPinyin, toneNames } from "../pinyinMarks";

describe("readPinyin", () => {
  it.each([
    ["xi3 huan5", "xǐhuan", [3, 5]],
    ["peng2 you5", "péngyou", [2, 5]],
    ["he1", "hē", [1]],
    ["hao3", "hǎo", [3]],
    ["dou1", "dōu", [1]],
    ["lv4", "lǜ", [4]],
    ["lu:4", "lǜ", [4]],
    ["ma0", "ma", [5]],
    ["nǐ hǎo", "nǐhǎo", [3, 3]],
    ["", "", []],
  ])("reads %s", (raw, marked, tones) => {
    expect(readPinyin(raw)).toEqual({ marked, tones });
  });
});

describe("toneNames", () => {
  it("names one or more syllables", () => {
    expect(toneNames([3, 5])).toBe("3rd tone, then neutral");
    expect(toneNames([1])).toBe("1st tone");
    expect(toneNames([5])).toBe("neutral tone");
  });
});
