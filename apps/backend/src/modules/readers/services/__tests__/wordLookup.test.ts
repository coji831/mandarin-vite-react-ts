/**
 * @file apps/backend/src/modules/readers/services/__tests__/wordLookup.test.ts
 * @description Unit tests for the pure word-lookup helpers (Epic 39 / Story 39-3):
 * the track-to-save-dimension mapping, tone numbers from stored pinyin, and the
 * glyph boundary check.
 */
import { describe, it, expect } from "vitest";
import { LEARNING_TRACKS, SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import { isWordGlyph, saveDimensionForTrack, toneNumbersFor } from "../wordLookup.js";

/** The glyph boundary is 10 characters; the constant is module-private, so the boundary is pinned here. */
const GLYPH_MAX = 10;

describe("saveDimensionForTrack (Epic 39 / Story 39-3)", () => {
  it("maps standard_hsk to digital_recognition", () => {
    expect(saveDimensionForTrack(LEARNING_TRACKS.STANDARD_HSK)).toBe(
      SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
    );
  });

  it("maps fast_casual to audio_spoken", () => {
    expect(saveDimensionForTrack(LEARNING_TRACKS.FAST_CASUAL)).toBe(SKILL_DIMENSIONS.AUDIO_SPOKEN);
  });

  it("maps a guest or an unchosen track (null) to null, which disables Save", () => {
    expect(saveDimensionForTrack(null)).toBeNull();
  });

  it("maps an unknown track value to null rather than guessing a dimension", () => {
    expect(saveDimensionForTrack("some_future_track")).toBeNull();
  });
});

describe("toneNumbersFor (Epic 39 / Story 39-3)", () => {
  it("reads one tone number per syllable from tone-marked pinyin", () => {
    expect(toneNumbersFor("nǐ hǎo")).toEqual([3, 3]);
  });

  it("reads tone numbers from digit-suffixed pinyin", () => {
    expect(toneNumbersFor("ni3 hao3")).toEqual([3, 3]);
  });

  it("keeps the neutral tone as 0 for both an unmarked syllable and a digit 5", () => {
    expect(toneNumbersFor("ma")).toEqual([0]);
    expect(toneNumbersFor("ma5")).toEqual([0]);
  });

  it("gives an empty array for missing or blank pinyin", () => {
    expect(toneNumbersFor(null)).toEqual([]);
    expect(toneNumbersFor("")).toEqual([]);
    expect(toneNumbersFor("   ")).toEqual([]);
  });
});

describe("isWordGlyph (Epic 39 / Story 39-3)", () => {
  it("accepts single and multi-character Hanzi up to the maximum length", () => {
    expect(isWordGlyph("学")).toBe(true);
    expect(isWordGlyph("你好")).toBe(true);
    expect(isWordGlyph("一".repeat(GLYPH_MAX))).toBe(true);
  });

  it.each([
    ["empty", ""],
    ["Latin letters", "hao"],
    ["Hanzi mixed with Latin", "你好a"],
    ["punctuation", "你好!"],
    ["whitespace", " "],
    ["longer than the maximum", "一".repeat(GLYPH_MAX + 1)],
  ])("rejects %s", (_label, glyph) => {
    expect(isWordGlyph(glyph)).toBe(false);
  });
});
