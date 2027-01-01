/**
 * @file features/telemetry/index.ts
 * @description Telemetry KPI reports feature barrel (Epic 47 / Story 47-10). The admin reports page composes these.
 */
export { TelemetryReportView } from "./components";
export type { TelemetryReportViewProps } from "./components";
export { useTelemetryKpis, useTelemetryExport } from "./hooks";
export type {
  TelemetryLoadStatus,
  UseTelemetryKpisResult,
  UseTelemetryExportResult,
} from "./hooks";
export {
  formatComplianceRatio,
  formatMetricValue,
  isReportEmpty,
  missingComplianceIds,
  buildKpiExport,
  downloadKpiExport,
} from "./logic";
export {
  TELEMETRY_EXPORT_FAILED_MESSAGE,
  TELEMETRY_EXPORT_INCOMPLETE_MESSAGE,
  TELEMETRY_EXPORT_REASON_NOT_READY,
  TELEMETRY_EXPORT_REASON_OFFLINE,
} from "./constants";
