import { describe, it, expect } from "vitest";
import {
  HSK_SYLLABUSES,
  DEFAULT_HSK_SYLLABUS,
  HSK_COUNTS,
  getCumulativeWordCount,
  getCumulativeCharCount,
  getCumulativeWritingCharCount,
  getNewWordCount,
  getNewCharCount,
  getNewWritingCharCount,
} from "../hsk-word-counts.js";

const HSK_2025 = HSK_SYLLABUSES.HSK_2025;
const HSK_2021 = HSK_SYLLABUSES.HSK_2021_DRAFT;
const BANDS = [1, 2, 3, 4, 5, 6, 7];

describe("HSK counts (Epic 27 / Story 27.5)", () => {
  it("names the two syllabuses and defaults to 2025", () => {
    expect(HSK_SYLLABUSES.HSK_2025).toBe("2025");
    expect(HSK_SYLLABUSES.HSK_2021_DRAFT).toBe("2021-draft");
    expect(DEFAULT_HSK_SYLLABUS).toBe("2025");
    expect(Object.isFrozen(HSK_SYLLABUSES)).toBe(true);
    expect(getCumulativeWordCount(1)).toBe(getCumulativeWordCount(1, HSK_2025));
  });

  it("records the 2025 cumulative word counts for every band", () => {
    const expected = [300, 500, 1000, 2000, 3600, 5400, 11000];
    BANDS.forEach((band, index) => {
      expect(getCumulativeWordCount(band, HSK_2025)).toBe(expected[index]);
    });
    expect(getCumulativeWordCount(6)).toBe(5400);
    expect(getCumulativeWordCount(9)).toBe(11000);
  });

  it("records the 2025 cumulative recognition character counts for every band", () => {
    const expected = [246, 371, 655, 1096, 1527, 1940, 3088];
    BANDS.forEach((band, index) => {
      expect(getCumulativeCharCount(band, HSK_2025)).toBe(expected[index]);
    });
    expect(getCumulativeCharCount(6)).toBe(1940);
    expect(getCumulativeCharCount(9)).toBe(3088);
  });

  it("records the 2025 cumulative writing character counts for every band", () => {
    const expected = [0, 100, 250, 400, 550, 700, 1200];
    BANDS.forEach((band, index) => {
      expect(getCumulativeWritingCharCount(band, HSK_2025)).toBe(expected[index]);
    });
    expect(getCumulativeWritingCharCount(9, HSK_2025)).toBe(1200);
  });

  it("aliases levels 7, 8 and 9 to the 7-9 band", () => {
    for (const level of [7, 8, 9]) {
      expect(getCumulativeWordCount(level, HSK_2025)).toBe(11000);
      expect(getCumulativeCharCount(level, HSK_2025)).toBe(3088);
      expect(getCumulativeWritingCharCount(level, HSK_2025)).toBe(1200);
      expect(getNewWordCount(level, HSK_2025)).toBe(level === 7 ? 5600 : 0);
    }
  });

  it("carries a 0 sentinel at index 0", () => {
    for (const series of Object.values(HSK_COUNTS)) {
      expect(series.words[0]).toBe(0);
      expect(series.recognitionCharacters[0]).toBe(0);
      expect(series.writingCharacters?.[0] ?? 0).toBe(0);
    }
  });

  it("derives new counts from the recorded deltas, not from a sum", () => {
    expect(getNewWordCount(1, HSK_2025)).toBe(300);
    expect(getNewWordCount(2, HSK_2025)).toBe(200);
    expect(getNewWordCount(3, HSK_2025)).toBe(500);
    expect(getNewWordCount(4, HSK_2025)).toBe(1000);
    expect(getNewWordCount(5, HSK_2025)).toBe(1600);
    expect(getNewWordCount(6, HSK_2025)).toBe(1800);

    expect(getNewCharCount(1, HSK_2025)).toBe(246);
    expect(getNewCharCount(2, HSK_2025)).toBe(125);
    expect(getNewCharCount(3, HSK_2025)).toBe(284);
    expect(getNewCharCount(4, HSK_2025)).toBe(441);
    expect(getNewCharCount(5, HSK_2025)).toBe(431);
    expect(getNewCharCount(6, HSK_2025)).toBe(413);

    expect(getNewWritingCharCount(1, HSK_2025)).toBe(0);
    expect(getNewWritingCharCount(2, HSK_2025)).toBe(100);
    expect(getNewWritingCharCount(3, HSK_2025)).toBe(150);
    expect(getNewWritingCharCount(6, HSK_2025)).toBe(150);
  });

  it("keeps the band deltas consistent with the cumulative total", () => {
    const sum = BANDS.slice(0, 6).reduce((total, band) => total + getNewWordCount(band), 0);
    expect(sum).toBe(getCumulativeWordCount(6));
  });

  it("records the 2021 draft as cumulative, with no writing series", () => {
    expect(getCumulativeWordCount(6, HSK_2021)).toBe(5456);
    expect(getCumulativeWordCount(9, HSK_2021)).toBe(11092);
    expect(getCumulativeCharCount(6, HSK_2021)).toBe(1800);
    expect(getCumulativeCharCount(9, HSK_2021)).toBe(3000);
    expect(getCumulativeWritingCharCount(6, HSK_2021)).toBeNull();
    expect(getNewWritingCharCount(6, HSK_2021)).toBeNull();
    expect(getNewWordCount(2, HSK_2021)).toBe(772);
  });

  it("never double-sums a cumulative value", () => {
    expect(getCumulativeWordCount(6)).not.toBe(17034);
    expect(getCumulativeCharCount(6)).not.toBe(6300);
  });

  it("returns 0 for levels outside 0..9", () => {
    for (const level of [-1, 10, 99, 2.5]) {
      expect(getCumulativeWordCount(level)).toBe(0);
      expect(getCumulativeCharCount(level)).toBe(0);
      expect(getCumulativeWritingCharCount(level)).toBe(0);
      expect(getNewWordCount(level)).toBe(0);
    }
  });

  it("throws on an unknown syllabus", () => {
    expect(() => getCumulativeWordCount(1, "2010")).toThrow("unknown HSK syllabus: 2010");
    expect(() => getCumulativeCharCount(1, "hsk3")).toThrow("unknown HSK syllabus: hsk3");
    expect(() => getCumulativeWritingCharCount(1, "2026")).toThrow("unknown HSK syllabus: 2026");
    expect(() => getNewWordCount(1, "2020")).toThrow("unknown HSK syllabus: 2020");
    expect(() => getNewCharCount(1, "2020")).toThrow("unknown HSK syllabus: 2020");
    expect(() => getNewWritingCharCount(1, "2020")).toThrow("unknown HSK syllabus: 2020");
  });

  it("freezes every exported series", () => {
    expect(Object.isFrozen(HSK_COUNTS)).toBe(true);
    for (const series of Object.values(HSK_COUNTS)) {
      expect(Object.isFrozen(series)).toBe(true);
      expect(Object.isFrozen(series.words)).toBe(true);
      expect(Object.isFrozen(series.recognitionCharacters)).toBe(true);
      if (series.writingCharacters !== null) {
        expect(Object.isFrozen(series.writingCharacters)).toBe(true);
      }
    }
  });
});
