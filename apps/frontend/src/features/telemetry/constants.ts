/**
 * @file features/telemetry/constants.ts
 * @description Copy and fixed ordering for the admin telemetry reports page (Epic 47 / Story 47-10).
 * The error message matches the backend `LOAD_ERROR` text in Story 47-9 so the two stay in step.
 */
import type { KpiComplianceDefinitionId, KpiMetricDefinitionId } from "@mandarin/shared-types";

export const TELEMETRY_ERROR_MESSAGE = "Failed to load telemetry KPIs";
export const TELEMETRY_OFFLINE_MESSAGE =
  "You are offline. The telemetry report needs a connection.";
export const TELEMETRY_GUEST_CAPTION = "Registered learners only; guest activity is not counted";
export const TELEMETRY_EXPORT_REASON_OFFLINE = "Export needs a connection.";
export const TELEMETRY_EXPORT_REASON_NOT_READY = "Export is available once the report has loaded.";
export const TELEMETRY_EXPORT_INCOMPLETE_MESSAGE =
  "The report is incomplete, so it cannot be exported. Reload to try again.";
export const TELEMETRY_EXPORT_FAILED_MESSAGE = "The report could not be exported. Try again.";
export const TELEMETRY_INSUFFICIENT_LABEL = "Insufficient data";
export const TELEMETRY_EMPTY_TITLE = "No telemetry yet";
export const TELEMETRY_EMPTY_DESCRIPTION =
  "No learner activity has been recorded in this window yet. Activity appears here once registered learners study.";

/** Display label for each headline metric, in report order. */
export const METRIC_LABEL: Record<KpiMetricDefinitionId, string> = {
  "KPI-WEEK2-REGISTERED-RETENTION": "Week-2 registered retention",
  "KPI-PIVOT-REVEAL-TAP-RATE": "Pinyin reveal-tap rate",
  "KPI-PIVOT-CLEAN-HANZI-ADOPTION": "Clean-hanzi adoption",
  "KPI-PIVOT-CHURN-COHORT": "Pivot churn cohort",
  "KPI-SWITCH-ADOPTION": "Switch adoption",
};

/** The twelve compliance rows in report order: CR-01..CR-06 then PS-01..PS-06. */
export const COMPLIANCE_IDS: readonly KpiComplianceDefinitionId[] = [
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
