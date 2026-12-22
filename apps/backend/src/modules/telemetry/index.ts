/**
 * @file apps/backend/src/modules/telemetry/index.ts
 * @description Telemetry module barrel (Epic 47). Story 47-1 exposes the week-2 retention pure function.
 */
export {
  computeWeek2RegisteredRetention,
  MILLIS_PER_DAY,
  WEEK2_FIRST_DAY,
  WEEK2_LAST_DAY,
} from "./services/week2Retention.js";
export type {
  ActivityOccurrenceRecord,
  RegisteredLearnerRecord,
  Week2RetentionResult,
} from "./services/week2Retention.js";
export { TelemetryReadRepository } from "./repositories/TelemetryReadRepository.js";
export type {
  ActivityEventReadQuery,
  ActivityEventReadRow,
  PathTransitionReadQuery,
  PathTransitionReadRow,
  TelemetryWindow,
} from "./repositories/TelemetryReadRepository.js";
export { buildKpiReport } from "./services/kpiReport.js";
export type { KpiReportInput } from "./services/kpiReport.js";
export { KpiReportService } from "./services/KpiReportService.js";
export { CrPsMissingRowError } from "./services/crPsCompliance.js";
export { TelemetryModule } from "./nest/telemetry.module.js";
