/**
 * @file features/telemetry/logic.ts
 * @description Helpers for the telemetry reports page (Epic 47 / Story 47-10): ratio formatting (an
 * insufficient ratio is an em-dash, never 0%), the missing compliance-row check, and the JSON export.
 * All functions are pure except `downloadKpiExport`, the one side-effecting helper: it creates an object
 * URL, appends a temporary anchor to `document.body`, clicks it and revokes the URL.
 */
import type { KpiComplianceRow, KpiMetric, KpiReport } from "@mandarin/shared-types";
import { COMPLIANCE_IDS } from "./constants";

const EM_DASH = "\u2014";

/** A ratio as a percentage with one decimal; an insufficient metric is an em-dash, never 0%. */
export function formatMetricValue(metric: KpiMetric): string {
  if (metric.insufficient) return EM_DASH;
  return `${(metric.value * 100).toFixed(1)}%`;
}

/** A compliance ratio as a percentage; an insufficient row is an em-dash. */
export function formatComplianceRatio(row: KpiComplianceRow): string {
  if (row.insufficient) return EM_DASH;
  return `${(row.ratio * 100).toFixed(1)}%`;
}

/** Ids from the expected twelve that the report does not carry, in report order. */
export function missingComplianceIds(report: KpiReport): string[] {
  const present = new Set(report.complianceRows.map((row) => row.definitionId));
  return COMPLIANCE_IDS.filter((id) => !present.has(id));
}

/** True when every headline metric has a zero denominator, so the report has nothing to measure yet. */
export function isReportEmpty(report: KpiReport): boolean {
  return [
    report.week2Retention,
    report.revealTapRate,
    report.cleanHanziAdoption,
    report.pivotChurnCohort,
    report.switchAdoption,
  ].every((metric) => metric.insufficient);
}

/** The report as pretty-printed JSON, the export payload. */
export function buildKpiExport(report: KpiReport): string {
  return JSON.stringify(report, null, 2);
}

/** Triggers a browser download of the report as a JSON file. */
export function downloadKpiExport(report: KpiReport): void {
  const blob = new Blob([buildKpiExport(report)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `telemetry-kpis-${report.generatedAt.slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
