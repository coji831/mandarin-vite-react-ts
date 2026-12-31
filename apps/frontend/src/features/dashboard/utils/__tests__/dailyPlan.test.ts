// @vitest-environment node
/**
 * @file utils/__tests__/dailyPlan.test.ts
 * @description Unit tests for the daily-plan formatting helpers (Epic 35 /
 * Story 35-8): percentages from server ratios (whole + fractional), band chip
 * labels (writing names the official subset), item count, and the degraded
 * note carrying server band values (never fabricated anchors).
 */
import { describe, expect, it } from "vitest";
import {
  bandChipLabel,
  bandValueLabel,
  degradedBandNote,
  formatBandPercent,
  itemCountLabel,
  totalPlanItems,
} from "../dailyPlan";
import { makeDegradedPlan, makeStandardPlan } from "../../__tests__/dailyPlanFixtures";

describe("formatBandPercent", () => {
  it("formats whole percentages without a decimal", () => {
    expect(formatBandPercent(0.45)).toBe("45%");
    expect(formatBandPercent(0.1)).toBe("10%");
  });

  it("keeps one decimal for fractional server ratios", () => {
    expect(formatBandPercent(17 / 40)).toBe("42.5%");
  });

  it("formats zero and invalid ratios as 0%", () => {
    expect(formatBandPercent(0)).toBe("0%");
    expect(formatBandPercent(-1)).toBe("0%");
    expect(formatBandPercent(Number.NaN)).toBe("0%");
  });
});

describe("band labels", () => {
  it("labels each band with its name and server percentage", () => {
    expect(bandValueLabel({ skillMode: "listening_speaking", ratio: 0.45 })).toBe(
      "Listening & speaking 45%",
    );
    expect(bandValueLabel({ skillMode: "reading_recognition", ratio: 0.45 })).toBe(
      "Reading & recognition 45%",
    );
  });

  it("names the official subset on the writing band chip only", () => {
    expect(bandChipLabel({ skillMode: "writing", ratio: 0.1 })).toBe(
      "Writing 10% · official subset",
    );
    expect(bandChipLabel({ skillMode: "listening_speaking", ratio: 0.45 })).toBe(
      "Listening & speaking 45%",
    );
  });
});

describe("item count", () => {
  it("counts items across every block", () => {
    expect(totalPlanItems(makeStandardPlan())).toBe(20);
  });

  it("uses singular and plural labels", () => {
    expect(itemCountLabel(1)).toBe("1 item");
    expect(itemCountLabel(20)).toBe("20 items");
  });
});

describe("degradedBandNote", () => {
  it("reports the server band values verbatim, not the anchor targets", () => {
    const note = degradedBandNote(makeDegradedPlan().bands);
    expect(note).toContain("Listening & speaking 50%");
    expect(note).toContain("Reading & recognition 50%");
    expect(note).toContain("Writing 0%");
    expect(note).not.toContain("42.5%");
    expect(note).not.toContain("12.5%");
    expect(note).not.toContain("45%");
  });
});
