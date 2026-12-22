/**
 * @file apps/backend/src/modules/telemetry/services/kpiReport.ts
 * @description Epic 47 / Story 47-9: pure composition of the `KpiReport` from the metric functions
 * (47-1 retention, 47-4 pivot, 47-5 switch, 47-6 guardrail events, 47-8 CR/PS rows). No I/O and no
 * clock: the caller passes `now` and every record.
 *
 * Inputs the read adapters cannot supply yet (pivot learner state, composed queues, item mastery and
 * the other fixture-only CR/PS inputs) are passed in as empty lists. Those metrics and rows then
 * report `insufficient: true`; they never fabricate a value. The limitation is recorded in the 47-9 doc.
 */

import { FAST_CASUAL_BAND_BOUNDS } from "@mandarin/shared-constants";
import type {
  KpiComplianceRow,
  KpiMetric,
  KpiMetricDefinitionId,
  KpiReport,
} from "@mandarin/shared-types";
import { buildCrPsComplianceReport, type CrPsComplianceRow } from "./crPsCompliance.js";
import {
  computeCleanHanziAdoption,
  computePivotChurnCohort,
  computeRevealTapRate,
  type PivotActivityRecord,
  type PivotLearnerRecord,
  type PivotMetricResult,
} from "./pivotMetrics.js";
import type { GuardrailEventRecord } from "./guardrailCompliance.js";
import {
  computeWeek2RegisteredRetention,
  type ActivityOccurrenceRecord,
  type RegisteredLearnerRecord,
} from "./week2Retention.js";
import { computeSwitchAdoption, type SwitchTransitionRecord } from "./switchAdoption.js";

/** Everything the KPI report reads, already shaped by the read adapters. */
export interface KpiReportInput {
  /** The instant the report is computed at; also the CR-03 week anchor. */
  now: Date;
  registrations: readonly RegisteredLearnerRecord[];
  /** Every registered-learner ActivityEvent occurrence, for the week-2 rule. */
  activity: readonly ActivityOccurrenceRecord[];
  /** Reveal-tap and review-rating occurrences for the pivot metrics. */
  pivotActivity: readonly PivotActivityRecord[];
  /** Pivot learner state. Empty until a learner-state adapter ships; metrics are then insufficient. */
  pivotLearners: readonly PivotLearnerRecord[];
  switchTransitions: readonly SwitchTransitionRecord[];
  /** Speaking-session and zero-output events for CR-03. */
  guardrailEvents: readonly GuardrailEventRecord[];
}

function distinctUsers(records: readonly { userId: string }[]): number {
  return new Set(records.map((record) => record.userId)).size;
}

function metricOf(
  definitionId: KpiMetricDefinitionId,
  result: { value: number; insufficient: boolean; numerator: number; denominator: number },
  cohortSize: number,
): KpiMetric {
  return {
    definitionId,
    value: result.value,
    numerator: result.numerator,
    denominator: result.denominator,
    cohortSize,
    insufficient: result.insufficient,
  };
}

function complianceRowOf(row: CrPsComplianceRow): KpiComplianceRow {
  return {
    definitionId: row.definitionId,
    label: row.label,
    value: row.value,
    ratio: row.ratio,
    compliant: row.compliant,
    insufficient: row.insufficient,
  };
}

/**
 * Compose the KPI report. The twelve compliance rows come from `buildCrPsComplianceReport`, which
 * throws `CrPsMissingRowError` if a row is absent; that error is not caught here, so the caller decides
 * how the export fails (AC5).
 */
export function buildKpiReport(input: KpiReportInput): KpiReport {
  const retention = computeWeek2RegisteredRetention(input.registrations, input.activity);
  const reveal: PivotMetricResult = computeRevealTapRate(input.pivotActivity);
  const clean: PivotMetricResult = computeCleanHanziAdoption(input.pivotLearners);
  const churn: PivotMetricResult = computePivotChurnCohort(
    input.pivotLearners,
    input.pivotActivity,
  );
  const switches = computeSwitchAdoption(input.switchTransitions);

  const complianceRows = buildCrPsComplianceReport({
    weekOf: input.now,
    learners: [],
    events: input.guardrailEvents,
    items: [],
    hskScopeItemIds: [],
    recognitionQueueItemIds: [],
    fastCasualQueues: [],
    fastCasualBounds: FAST_CASUAL_BAND_BOUNDS,
    creditTransfers: [],
    carryoverSummaries: [],
    beginnerDrills: [],
    characterPreviews: [],
    gapQueueEntries: [],
    grammarExamples: [],
  });

  return {
    generatedAt: input.now.toISOString(),
    week2Retention: {
      definitionId: "KPI-WEEK2-REGISTERED-RETENTION",
      value: retention.value,
      numerator: retention.activeCount,
      denominator: retention.cohortSize,
      cohortSize: retention.cohortSize,
      insufficient: retention.insufficient,
    },
    revealTapRate: metricOf(
      "KPI-PIVOT-REVEAL-TAP-RATE",
      reveal,
      distinctUsers(input.pivotActivity),
    ),
    cleanHanziAdoption: metricOf("KPI-PIVOT-CLEAN-HANZI-ADOPTION", clean, clean.denominator),
    pivotChurnCohort: metricOf("KPI-PIVOT-CHURN-COHORT", churn, churn.denominator),
    switchAdoption: metricOf("KPI-SWITCH-ADOPTION", switches, switches.denominator),
    complianceRows: complianceRows.map(complianceRowOf),
  };
}
