/**
 * @file apps/backend/src/modules/speech-scoring/services/__tests__/tone-sandhi.test.ts
 * @description Unit tests for the seam-level neutral-tone and tone-sandhi rule
 * set (Epic 31 / Story 31-2, AC5): third-tone sandhi (三声变调), 一/不 sandhi,
 * neutral tone (轻声) preservation and pinyin base normalisation.
 */
import { describe, it, expect } from "vitest";
import {
  applyThirdToneSandhi,
  applyYiBuSandhi,
  basePinyin,
  expectedSpokenTones,
  isNeutralTone,
  parseTonePattern,
  type ScoredTone,
} from "../tone-sandhi.js";

describe("parseTonePattern", () => {
  it("parses tone patterns into tone numbers", () => {
    expect(parseTonePattern("1+2")).toEqual([1, 2]);
    expect(parseTonePattern("3+3")).toEqual([3, 3]);
    expect(parseTonePattern(" 4 + 5 ")).toEqual([4, 5]);
  });

  it("drops malformed tokens", () => {
    expect(parseTonePattern("bad+1+6+0+2")).toEqual([1, 2]);
    expect(parseTonePattern("")).toEqual([]);
    expect(parseTonePattern("1++2")).toEqual([1, 2]);
  });
});

describe("applyThirdToneSandhi (三声变调)", () => {
  it("turns every third tone except the last in a run into a second tone", () => {
    expect(applyThirdToneSandhi([3, 3])).toEqual([2, 3]);
    expect(applyThirdToneSandhi([3, 3, 3])).toEqual([2, 2, 3]);
    expect(applyThirdToneSandhi([1, 3, 3, 2])).toEqual([1, 2, 3, 2]);
  });

  it("leaves isolated third tones, non-third sequences and neutral tones unchanged", () => {
    expect(applyThirdToneSandhi([3])).toEqual([3]);
    expect(applyThirdToneSandhi([1, 2, 4])).toEqual([1, 2, 4]);
    expect(applyThirdToneSandhi([3, 5])).toEqual([3, 5]);
    expect(applyThirdToneSandhi([3, 3, 5])).toEqual([2, 3, 5]);
  });

  it("does not mutate the input array", () => {
    const input: ScoredTone[] = [3, 3];
    applyThirdToneSandhi(input);
    expect(input).toEqual([3, 3]);
  });
});

describe("applyYiBuSandhi (一/不 sandhi)", () => {
  it("一 becomes 2 before a fourth tone", () => {
    expect(applyYiBuSandhi(["yī", "cì"], [1, 4])).toEqual([2, 4]);
  });

  it("一 becomes 4 before tones 1, 2 and 3", () => {
    expect(applyYiBuSandhi(["yī", "tiān"], [1, 1])).toEqual([4, 1]);
    expect(applyYiBuSandhi(["yī", "nián"], [1, 2])).toEqual([4, 2]);
    expect(applyYiBuSandhi(["yī", "běn"], [1, 3])).toEqual([4, 3]);
  });

  it("不 becomes 2 before a fourth tone and stays 4 otherwise", () => {
    expect(applyYiBuSandhi(["bù", "shì"], [4, 4])).toEqual([2, 4]);
    expect(applyYiBuSandhi(["bù", "tīng"], [4, 1])).toEqual([4, 1]);
    expect(applyYiBuSandhi(["bù", "máng"], [4, 2])).toEqual([4, 2]);
    expect(applyYiBuSandhi(["bù", "hǎo"], [4, 3])).toEqual([4, 3]);
  });

  it("never changes neutral tones (轻声) and leaves 一 unchanged before a neutral tone", () => {
    expect(applyYiBuSandhi(["mā", "ma"], [1, 5])).toEqual([1, 5]);
    expect(applyYiBuSandhi(["yī", "ge"], [1, 5])).toEqual([1, 5]);
    expect(applyYiBuSandhi(["bù", "de"], [4, 5])).toEqual([4, 5]);
  });

  it("does not mutate the input array", () => {
    const input: ScoredTone[] = [1, 4];
    applyYiBuSandhi(["yī", "cì"], input);
    expect(input).toEqual([1, 4]);
  });
});

describe("basePinyin", () => {
  it("strips tone marks, digits and whitespace and lowercases", () => {
    expect(basePinyin("bù")).toBe("bu");
    expect(basePinyin("yī")).toBe("yi");
    expect(basePinyin("nǐ hǎo")).toBe("nihao");
    expect(basePinyin("ma5")).toBe("ma");
    expect(basePinyin(" MA ")).toBe("ma");
  });
});

describe("isNeutralTone", () => {
  it("identifies tone 5 only", () => {
    expect(isNeutralTone(5)).toBe(true);
    expect(isNeutralTone(1)).toBe(false);
    expect(isNeutralTone(4)).toBe(false);
  });
});

describe("expectedSpokenTones", () => {
  it("combines third-tone sandhi, 一/不 sandhi and neutral-tone preservation", () => {
    expect(expectedSpokenTones(["nǐ", "hǎo"], [3, 3])).toEqual([2, 3]);
    expect(expectedSpokenTones(["yī", "cì"], [1, 4])).toEqual([2, 4]);
    expect(expectedSpokenTones(["bù", "shì"], [4, 4])).toEqual([2, 4]);
    expect(expectedSpokenTones(["tā", "de"], [1, 5])).toEqual([1, 5]);
  });

  it("evaluates 一 against the post-third-tone-sandhi following tone", () => {
    // 3+3 → 2+3 first; 一 before the now-second tone becomes 4.
    expect(expectedSpokenTones(["yī", "qǐ", "zǒu"], [1, 3, 3])).toEqual([4, 2, 3]);
  });

  it("keeps neutral tone (轻声) as tone 5 with no lexical contour target", () => {
    expect(expectedSpokenTones(["mā", "ma"], [1, 5])).toEqual([1, 5]);
    expect(expectedSpokenTones(["nǐ", "ma"], [3, 5])).toEqual([3, 5]);
  });
});
