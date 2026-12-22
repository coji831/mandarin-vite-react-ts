/**
 * @file packages/shared-types/src/telemetry-kpi.ts
 * @description Epic 47 / Story 47-9: the `KpiReport` response contract served by
 * `GET /v1/admin/telemetry/kpis` (admin-guarded). Consumed by the reports page (Story 47-10).
 *
 * Every metric carries `value`, `numerator`, `denominator`, `cohortSize`, `insufficient` and its
 * `definitionId`. `insufficient: true` means the denominator is zero, so `value` is not a measurement.
 */

/** Metric definition ids served in `KpiReport`. */
export type KpiMetricDefinitionId =
  | "KPI-WEEK2-REGISTERED-RETENTION"
  | "KPI-PIVOT-REVEAL-TAP-RATE"
  | "KPI-PIVOT-CLEAN-HANZI-ADOPTION"
  | "KPI-PIVOT-CHURN-COHORT"
  | "KPI-SWITCH-ADOPTION";

/** One headline KPI: a ratio with its counts. */
export interface KpiMetric {
  definitionId: KpiMetricDefinitionId;
  /** `numerator / denominator`, or 0 when the denominator is 0. */
  value: number;
  numerator: number;
  denominator: number;
  /** Population the ratio is taken over (the cohort or the denominator population). */
  cohortSize: number;
  /** True when the denominator is zero, so `value` is not a measurement. */
  insufficient: boolean;
}

/** Compliance row ids: the six CR and six PS rows of Story 47-8. */
export type KpiComplianceDefinitionId =
  | "CR-01"
  | "CR-02"
  | "CR-03"
  | "CR-04"
  | "CR-05"
  | "CR-06"
  | "PS-01"
  | "PS-02"
  | "PS-03"
  | "PS-04"
  | "PS-05"
  | "PS-06";

/** One CR or PS compliance row as reported by the endpoint. */
export interface KpiComplianceRow {
  definitionId: KpiComplianceDefinitionId;
  label: string;
  /** Units evaluated by the row. */
  value: number;
  /** Compliant units over evaluated units; 0 when nothing was evaluated. */
  ratio: number;
  compliant: boolean;
  insufficient: boolean;
}

/** The full KPI report: the headline metrics and the twelve compliance rows, in report order. */
export interface KpiReport {
  /** ISO-8601 instant the report was computed at. */
  generatedAt: string;
  week2Retention: KpiMetric;
  revealTapRate: KpiMetric;
  cleanHanziAdoption: KpiMetric;
  pivotChurnCohort: KpiMetric;
  switchAdoption: KpiMetric;
  /** Exactly twelve rows, CR-01..CR-06 then PS-01..PS-06. */
  complianceRows: KpiComplianceRow[];
}
