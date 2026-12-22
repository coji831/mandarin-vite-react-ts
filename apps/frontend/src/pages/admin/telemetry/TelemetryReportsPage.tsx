/**
 * @file pages/admin/telemetry/TelemetryReportsPage.tsx
 * @description Route container for `/admin/telemetry` (Epic 47 Story 47-10; `reports` archetype, Browse).
 * PageShell (reports measure) -> PageHeader (title and the one primary "Export report" action) -> PageStack -> the
 * report view. Mounted behind ProtectedRoute and AdminRoute; the backend enforces the admin guard on the KPI endpoint. The guest
 * caption reads `user.isAdmin` from the auth context.
 *
 * Export downloads the loaded report as JSON. It is disabled while offline or before the report has loaded, with
 * the reason linked by aria-describedby. An incomplete report (a missing CR/PS row) and a failed download both
 * surface as a spine Toast with tone error.
 */
import { useState } from "react";
import { Button, Toast } from "@coji831/spine-react";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { useAuth } from "features/auth";
import {
  TelemetryReportView,
  TELEMETRY_EXPORT_FAILED_MESSAGE,
  TELEMETRY_EXPORT_INCOMPLETE_MESSAGE,
  TELEMETRY_EXPORT_REASON_NOT_READY,
  TELEMETRY_EXPORT_REASON_OFFLINE,
  downloadKpiExport,
  missingComplianceIds,
  useTelemetryKpis,
} from "features/telemetry";

const EXPORT_REASON_ID = "telemetry-export-reason";

export function TelemetryReportsPage() {
  const { report, status, offline, retry } = useTelemetryKpis();
  const { user } = useAuth();
  const [exportError, setExportError] = useState<string | null>(null);

  const exportReason = offline
    ? TELEMETRY_EXPORT_REASON_OFFLINE
    : status !== "ready" || report === null
      ? TELEMETRY_EXPORT_REASON_NOT_READY
      : null;
  const exportDisabled = exportReason !== null;

  const handleExport = () => {
    if (report === null) return;
    if (missingComplianceIds(report).length > 0) {
      setExportError(TELEMETRY_EXPORT_INCOMPLETE_MESSAGE);
      return;
    }
    try {
      downloadKpiExport(report);
      setExportError(null);
    } catch {
      setExportError(TELEMETRY_EXPORT_FAILED_MESSAGE);
    }
  };

  return (
    <PageShell archetype="reports">
      <PageStack>
        <PageHeader
          title="Telemetry KPIs"
          description="Week-2 retention, pivot, switch adoption and CR/PS compliance rows for registered learners."
        >
          <div className="flex-col gap-xs">
            <Button
              variant="primary"
              onClick={handleExport}
              disabled={exportDisabled}
              aria-describedby={exportDisabled ? EXPORT_REASON_ID : undefined}
            >
              Export report
            </Button>
            {exportReason !== null ? (
              <p id={EXPORT_REASON_ID} className="font-sm text-muted m-0">
                {exportReason}
              </p>
            ) : null}
          </div>
        </PageHeader>
        <TelemetryReportView
          report={report}
          status={status}
          offline={offline}
          isAdmin={user?.isAdmin === true}
          onRetry={retry}
        />
      </PageStack>
      {exportError !== null ? (
        <Toast
          tone="error"
          message={exportError}
          onDismiss={() => setExportError(null)}
          duration={0}
        />
      ) : null}
    </PageShell>
  );
}

export default TelemetryReportsPage;
