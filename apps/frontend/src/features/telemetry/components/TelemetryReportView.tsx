/**
 * @file features/telemetry/components/TelemetryReportView.tsx
 * @description Presentational body of the telemetry reports page (Epic 47 / Story 47-10; `reports` archetype).
 * Renders the offline, error, loading, empty and populated states: a PageGrid of headline KPI tiles (spine Card
 * with Badge and Skeleton), a DataTable of headline metrics, a DataTable of the twelve CR/PS compliance rows, a
 * warn Alert for any missing row, and the guest caption (admins only, driven by the `isAdmin` prop). Props only;
 * no fetching, no store.
 *
 * A rate with an empty cohort is an em-dash, never 0%, and carries the "Insufficient data" text (not colour alone).
 */
import { Alert, Card, DataTable, Empty, Skeleton } from "@coji831/spine-react";
import type { DataTableColumn } from "@coji831/spine-react";
import type { KpiComplianceRow, KpiMetric, KpiReport } from "@mandarin/shared-types";
import { PageGrid } from "shared/components";
import {
  METRIC_LABEL,
  TELEMETRY_EMPTY_DESCRIPTION,
  TELEMETRY_EMPTY_TITLE,
  TELEMETRY_ERROR_MESSAGE,
  TELEMETRY_GUEST_CAPTION,
  TELEMETRY_INSUFFICIENT_LABEL,
  TELEMETRY_OFFLINE_MESSAGE,
} from "../constants";
import {
  formatComplianceRatio,
  formatMetricValue,
  isReportEmpty,
  missingComplianceIds,
} from "../logic";
import type { TelemetryLoadStatus } from "../hooks";

export interface TelemetryReportViewProps {
  report: KpiReport | null;
  status: TelemetryLoadStatus;
  offline: boolean;
  /** The signed-in user's admin flag (`user.isAdmin`). The guest caption is shown only when true. */
  isAdmin: boolean;
  onRetry: () => void;
}

const SKELETON_TILE_COUNT = 5;
/** Named scale of the skeleton tile height over the `--space-2xl` token; the token stays the source. */
const SKELETON_TILE_SCALE = 3;
const SKELETON_TILE_HEIGHT = `calc(var(--space-2xl) * ${SKELETON_TILE_SCALE})`;

function headlineMetrics(report: KpiReport): KpiMetric[] {
  return [
    report.week2Retention,
    report.revealTapRate,
    report.cleanHanziAdoption,
    report.pivotChurnCohort,
    report.switchAdoption,
  ];
}

function complianceResult(row: KpiComplianceRow): string {
  if (row.insufficient) return TELEMETRY_INSUFFICIENT_LABEL;
  return row.compliant ? "Compliant" : "Not compliant";
}

const METRIC_COLUMNS: DataTableColumn<KpiMetric>[] = [
  {
    id: "metric",
    header: "Metric",
    cell: (row) => METRIC_LABEL[row.definitionId],
  },
  { id: "value", header: "Value", align: "end", cell: (row) => formatMetricValue(row) },
  {
    id: "counts",
    header: "Count",
    align: "end",
    cell: (row) => `${row.numerator} of ${row.denominator}`,
  },
  { id: "cohort", header: "Cohort", align: "end", cell: (row) => String(row.cohortSize) },
  {
    id: "status",
    header: "Status",
    cell: (row) => (row.insufficient ? TELEMETRY_INSUFFICIENT_LABEL : "Measured"),
  },
];

const COMPLIANCE_COLUMNS: DataTableColumn<KpiComplianceRow>[] = [
  { id: "row", header: "Row", cell: (row) => row.definitionId },
  { id: "label", header: "Check", cell: (row) => row.label },
  { id: "units", header: "Units", align: "end", cell: (row) => String(row.value) },
  { id: "ratio", header: "Ratio", align: "end", cell: (row) => formatComplianceRatio(row) },
  { id: "result", header: "Result", cell: (row) => complianceResult(row) },
];

export function TelemetryReportView({
  report,
  status,
  offline,
  isAdmin,
  onRetry,
}: TelemetryReportViewProps) {
  if (offline) {
    return <Alert tone="warn" title={TELEMETRY_OFFLINE_MESSAGE} />;
  }

  if (status === "error") {
    return (
      <Alert
        tone="error"
        title={TELEMETRY_ERROR_MESSAGE}
        action={{ label: "Try again", onClick: onRetry }}
      />
    );
  }

  if (status === "loading" || report === null) {
    return (
      <>
        <PageGrid columns={4} aria-label="Headline KPIs loading">
          {Array.from({ length: SKELETON_TILE_COUNT }, (_, index) => (
            <div role="listitem" className="flex min-w-0" key={index}>
              <Skeleton variant="card" height={SKELETON_TILE_HEIGHT} />
            </div>
          ))}
        </PageGrid>
        <DataTable<KpiMetric>
          caption="Headline metrics"
          columns={METRIC_COLUMNS}
          rows={[]}
          getRowId={(row) => row.definitionId}
          isLoading
        />
        <DataTable<KpiComplianceRow>
          caption="Compliance rows"
          columns={COMPLIANCE_COLUMNS}
          rows={[]}
          getRowId={(row) => row.definitionId}
          isLoading
        />
      </>
    );
  }

  const missing = missingComplianceIds(report);
  const metrics = headlineMetrics(report);

  return (
    <>
      {isAdmin ? <Alert tone="info" title={TELEMETRY_GUEST_CAPTION} /> : null}
      {missing.length > 0 ? (
        <Alert tone="warn" title={`Missing compliance rows: ${missing.join(", ")}`}>
          The other rows are shown.
        </Alert>
      ) : null}
      {isReportEmpty(report) ? (
        <Empty title={TELEMETRY_EMPTY_TITLE} description={TELEMETRY_EMPTY_DESCRIPTION} />
      ) : null}
      <PageGrid columns={4} aria-label="Headline KPIs">
        {metrics.map((metric) => (
          <div role="listitem" className="flex min-w-0" key={metric.definitionId}>
            <Card
              title={METRIC_LABEL[metric.definitionId]}
              subtitle={formatMetricValue(metric)}
              supportingText={`${metric.numerator} of ${metric.denominator}, cohort ${metric.cohortSize}`}
              badge={metric.insufficient ? TELEMETRY_INSUFFICIENT_LABEL : undefined}
            />
          </div>
        ))}
      </PageGrid>
      <DataTable<KpiMetric>
        caption="Headline metrics"
        columns={METRIC_COLUMNS}
        rows={metrics}
        getRowId={(row) => row.definitionId}
      />
      <DataTable<KpiComplianceRow>
        caption="Compliance rows"
        columns={COMPLIANCE_COLUMNS}
        rows={report.complianceRows}
        getRowId={(row) => row.definitionId}
        empty={{
          title: "No compliance rows",
          description: "The report carries no CR or PS rows.",
        }}
      />
    </>
  );
}
