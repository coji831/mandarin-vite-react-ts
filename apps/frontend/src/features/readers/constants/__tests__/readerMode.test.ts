/**
 * @file constants/__tests__/readerMode.test.ts
 * @description Unit tests for the render-mode predicates (Story 39-4). Every
 * branch is pinned, including the fail-closed null/undefined path.
 */
import { describe, it, expect } from "vitest";
import { isReaderMode, showsPinyinTranscript, showsPills } from "../readerMode";

describe("isReaderMode", () => {
  it.each(["pinyin_assisted", "rolling_preview", "clean_hanzi"])("accepts %s", (value) => {
    expect(isReaderMode(value)).toBe(true);
  });

  it.each([undefined, null, "", "week4_preview", "clean_hanzi_pivot", 3])(
    "rejects unknown or missing value %j",
    (value) => {
      expect(isReaderMode(value)).toBe(false);
    },
  );
});

describe("showsPinyinTranscript", () => {
  it("offers the transcript in pinyin_assisted and rolling_preview", () => {
    expect(showsPinyinTranscript("pinyin_assisted")).toBe(true);
    expect(showsPinyinTranscript("rolling_preview")).toBe(true);
  });

  it("never offers the transcript in clean_hanzi", () => {
    expect(showsPinyinTranscript("clean_hanzi")).toBe(false);
  });

  it("fails closed on a null or missing mode", () => {
    expect(showsPinyinTranscript(null)).toBe(false);
    expect(showsPinyinTranscript(undefined)).toBe(false);
  });
});

describe("showsPills", () => {
  it("offers pills only in rolling_preview", () => {
    expect(showsPills("rolling_preview")).toBe(true);
    expect(showsPills("pinyin_assisted")).toBe(false);
    expect(showsPills("clean_hanzi")).toBe(false);
  });

  it("fails closed on a null or missing mode", () => {
    expect(showsPills(null)).toBe(false);
    expect(showsPills(undefined)).toBe(false);
  });
});
