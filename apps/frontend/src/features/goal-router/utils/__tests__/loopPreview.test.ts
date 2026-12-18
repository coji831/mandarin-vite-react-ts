/**
 * @file utils/__tests__/loopPreview.test.ts
 * @description Unit tests for the preview band formatting helpers (Epic 35 /
 * Story 35-14): server band bounds render as text ranges, never fabricated.
 */
import { describe, expect, it } from "vitest";
import { bandRangeLabel, formatBandPercent } from "../loopPreview";

describe("formatBandPercent", () => {
  it("formats whole and fractional shares as percentages", () => {
    expect(formatBandPercent(0.4)).toBe("40%");
    expect(formatBandPercent(0.45)).toBe("45%");
    expect(formatBandPercent(0.125)).toBe("12.5%");
    expect(formatBandPercent(0)).toBe("0%");
    expect(formatBandPercent(Number.NaN)).toBe("0%");
  });
});

describe("bandRangeLabel", () => {
  it("renders the server min–max range with the band label", () => {
    expect(bandRangeLabel({ skillMode: "listening_speaking", min: 0.4, max: 0.5 })).toBe(
      "Listening & speaking 40–50%",
    );
    expect(bandRangeLabel({ skillMode: "reading_recognition", min: 0.4, max: 0.45 })).toBe(
      "Reading & recognition 40–45%",
    );
    expect(bandRangeLabel({ skillMode: "writing", min: 0.1, max: 0.15 })).toBe("Writing 10–15%");
  });

  it("collapses an equal min/max to one percentage", () => {
    expect(bandRangeLabel({ skillMode: "writing", min: 0.1, max: 0.1 })).toBe("Writing 10%");
  });
});
