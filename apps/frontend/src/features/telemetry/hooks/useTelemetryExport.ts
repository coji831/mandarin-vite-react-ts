/**
 * @file features/telemetry/hooks/useTelemetryExport.ts
 * @description Export state for the admin telemetry reports page (Epic 47 / Story 47-10). Derives the reason the
 *   export is disabled (offline, or the report has not loaded), and holds the error an export raised. An incomplete
 *   report (a missing CR/PS row) and a failed download both set `exportError`; the page shows it as a Toast.
 */
import { useState } from "react";
import type { KpiReport } from "@mandarin/shared-types";
import { missingComplianceIds, downloadKpiExport } from "../logic";
import {
  TELEMETRY_EXPORT_FAILED_MESSAGE,
  TELEMETRY_EXPORT_INCOMPLETE_MESSAGE,
  TELEMETRY_EXPORT_REASON_NOT_READY,
  TELEMETRY_EXPORT_REASON_OFFLINE,
} from "../constants";
import type { TelemetryLoadStatus } from "./useTelemetryKpis";

export interface UseTelemetryExportResult {
  /** The reason the export is disabled, or null when it can run. */
  exportReason: string | null;
  exportDisabled: boolean;
  /** The message of the last failed export, or null. */
  exportError: string | null;
  handleExport: () => void;
  dismissExportError: () => void;
}

export function useTelemetryExport(
  report: KpiReport | null,
  status: TelemetryLoadStatus,
  offline: boolean,
): UseTelemetryExportResult {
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

  const dismissExportError = () => setExportError(null);

  return { exportReason, exportDisabled, exportError, handleExport, dismissExportError };
}
