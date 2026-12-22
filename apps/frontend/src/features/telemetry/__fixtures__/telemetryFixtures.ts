/**
 * @file features/telemetry/__fixtures__/telemetryFixtures.ts
 * @description Fixed KpiReport fixtures for the telemetry reports tests (Epic 47 / Story 47-10). A full report
 * carries the five headline metrics and the twelve CR/PS rows; the helpers derive the empty, insufficient and
 * incomplete variants from it.
 */
import type {
  KpiComplianceDefinitionId,
  KpiComplianceRow,
  KpiMetric,
  KpiMetricDefinitionId,
  KpiReport,
} from "@mandarin/shared-types";

export const GENERATED_AT = "2026-12-22T09:00:00.000Z";

function metric(
  definitionId: KpiMetricDefinitionId,
  numerator: number,
  denominator: number,
  cohortSize: number,
): KpiMetric {
  return {
    definitionId,
    value: denominator === 0 ? 0 : numerator / denominator,
    numerator,
    denominator,
    cohortSize,
    insufficient: denominator === 0,
  };
}

const COMPLIANCE_LABELS: Record<KpiComplianceDefinitionId, string> = {
  "CR-01": "Greeting reply in target language",
  "CR-02": "Tone pairs drilled",
  "CR-03": "Reveal used within limit",
  "CR-04": "Path switch confirmed",
  "CR-05": "Review queue cleared",
  "CR-06": "Speaking minutes logged",
  "PS-01": "Clean hanzi shown",
  "PS-02": "Pinyin reveal logged",
  "PS-03": "Composition mix in band",
  "PS-04": "Zero-output flag raised",
  "PS-05": "Guardrail target met",
  "PS-06": "Churn cohort tagged",
};

const ALL_COMPLIANCE_IDS: KpiComplianceDefinitionId[] = [
  "CR-01",
  "CR-02",
  "CR-03",
  "CR-04",
  "CR-05",
  "CR-06",
  "PS-01",
  "PS-02",
  "PS-03",
  "PS-04",
  "PS-05",
  "PS-06",
];

function compliance(definitionId: KpiComplianceDefinitionId, ratio: number): KpiComplianceRow {
  const insufficient = ratio < 0;
  return {
    definitionId,
    label: COMPLIANCE_LABELS[definitionId],
    value: 10,
    ratio: insufficient ? 0 : ratio,
    compliant: !insufficient && ratio >= 0.8,
    insufficient,
  };
}

/** A fully populated report: every metric measured, twelve compliance rows, the first two compliant. */
export const FULL_REPORT: KpiReport = {
  generatedAt: GENERATED_AT,
  week2Retention: metric("KPI-WEEK2-REGISTERED-RETENTION", 42, 100, 100),
  revealTapRate: metric("KPI-PIVOT-REVEAL-TAP-RATE", 18, 60, 60),
  cleanHanziAdoption: metric("KPI-PIVOT-CLEAN-HANZI-ADOPTION", 30, 50, 50),
  pivotChurnCohort: metric("KPI-PIVOT-CHURN-COHORT", 7, 25, 25),
  switchAdoption: metric("KPI-SWITCH-ADOPTION", 5, 20, 20),
  complianceRows: ALL_COMPLIANCE_IDS.map((id, index) => compliance(id, index < 2 ? 0.9 : 0.5)),
};

/** Every headline metric has a zero denominator, so the report has nothing to measure yet. */
export const EMPTY_REPORT: KpiReport = {
  ...FULL_REPORT,
  week2Retention: metric("KPI-WEEK2-REGISTERED-RETENTION", 0, 0, 0),
  revealTapRate: metric("KPI-PIVOT-REVEAL-TAP-RATE", 0, 0, 0),
  cleanHanziAdoption: metric("KPI-PIVOT-CLEAN-HANZI-ADOPTION", 0, 0, 0),
  pivotChurnCohort: metric("KPI-PIVOT-CHURN-COHORT", 0, 0, 0),
  switchAdoption: metric("KPI-SWITCH-ADOPTION", 0, 0, 0),
  complianceRows: ALL_COMPLIANCE_IDS.map((id) => compliance(id, -1)),
};

/** One metric has an empty cohort (insufficient); the others are measured. */
export const INSUFFICIENT_REPORT: KpiReport = {
  ...FULL_REPORT,
  switchAdoption: metric("KPI-SWITCH-ADOPTION", 0, 0, 0),
};

/** The report with CR-03 and PS-02 removed, as the backend returns it when a row is missing. */
export const MISSING_ROWS_REPORT: KpiReport = {
  ...FULL_REPORT,
  complianceRows: FULL_REPORT.complianceRows.filter(
    (row) => row.definitionId !== "CR-03" && row.definitionId !== "PS-02",
  ),
};
