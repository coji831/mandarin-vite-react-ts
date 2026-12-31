// @vitest-environment node
/**
 * logic.test.ts — Epic 47 / Story 47-10. The pure helpers: an insufficient ratio is an em-dash (never 0%), the
 * missing CR/PS row check, the empty-report test and the JSON export payload.
 */
import { describe, it, expect } from "vitest";
import {
  buildKpiExport,
  formatComplianceRatio,
  formatMetricValue,
  isReportEmpty,
  missingComplianceIds,
} from "../logic";
import { COMPLIANCE_IDS } from "../constants";
import {
  EMPTY_REPORT,
  FULL_REPORT,
  INSUFFICIENT_REPORT,
  MISSING_ROWS_REPORT,
} from "../__fixtures__/telemetryFixtures";

describe("formatMetricValue", () => {
  it("formats a measured ratio as a percentage with one decimal", () => {
    expect(formatMetricValue(FULL_REPORT.week2Retention)).toBe("42.0%");
  });

  it("shows an em-dash, never 0%, for an insufficient metric", () => {
    expect(formatMetricValue(EMPTY_REPORT.week2Retention)).toBe("\u2014");
    expect(formatMetricValue(INSUFFICIENT_REPORT.switchAdoption)).toBe("\u2014");
  });
});

describe("formatComplianceRatio", () => {
  it("shows an em-dash for an insufficient compliance row", () => {
    const row = EMPTY_REPORT.complianceRows[0];
    expect(formatComplianceRatio(row)).toBe("\u2014");
  });

  it("formats a measured compliance ratio as a percentage", () => {
    expect(formatComplianceRatio(FULL_REPORT.complianceRows[0])).toBe("90.0%");
  });
});

describe("missingComplianceIds", () => {
  it("returns nothing when all twelve rows are present", () => {
    expect(missingComplianceIds(FULL_REPORT)).toEqual([]);
  });

  it("returns the absent ids in report order", () => {
    expect(missingComplianceIds(MISSING_ROWS_REPORT)).toEqual(["CR-03", "PS-02"]);
  });

  it("expects exactly the twelve CR/PS ids", () => {
    expect(COMPLIANCE_IDS).toHaveLength(12);
  });
});

describe("isReportEmpty", () => {
  it("is true only when every headline metric has a zero denominator", () => {
    expect(isReportEmpty(EMPTY_REPORT)).toBe(true);
    expect(isReportEmpty(FULL_REPORT)).toBe(false);
    expect(isReportEmpty(INSUFFICIENT_REPORT)).toBe(false);
  });
});

describe("buildKpiExport", () => {
  it("serialises the full report as pretty-printed JSON that round-trips", () => {
    const text = buildKpiExport(FULL_REPORT);
    expect(text).toContain("\n  ");
    expect(JSON.parse(text)).toEqual(FULL_REPORT);
  });
});
