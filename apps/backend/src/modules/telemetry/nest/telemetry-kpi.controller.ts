/**
 * @file apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts
 * @description Epic 47 / Story 47-9: `GET /v1/admin/telemetry/kpis` (ROUTE_PATTERNS
 * `adminTelemetryKpis`). Guarded by `AuthGuard` (401 when no token) then `AdminGuard` (403 when the
 * token is not admin). Responds with the `{ success, data }` envelope.
 *
 * Any failure while loading or composing the report, including `CrPsMissingRowError`, is returned as
 * `LOAD_ERROR` with "Failed to load telemetry KPIs". The error is serialized by `AppExceptionFilter`
 * into `{ code, message, requestId }`.
 */
import { Controller, Get, Inject, InternalServerErrorException, UseGuards } from "@nestjs/common";
import type { KpiReport } from "@mandarin/shared-types";
import { AdminGuard } from "../../../nest/guards/admin.guard.js";
import { AuthGuard } from "../../../nest/guards/auth-guard.js";
import { createLogger } from "../../../shared/utils/logger.js";
import { KpiReportService } from "../services/KpiReportService.js";

const logger = createLogger("TelemetryKpiController");

export const LOAD_ERROR_CODE = "LOAD_ERROR";
export const LOAD_ERROR_MESSAGE = "Failed to load telemetry KPIs";

@Controller("v1/admin/telemetry")
export class TelemetryKpiNestController {
  constructor(@Inject(KpiReportService) private readonly reports: KpiReportService) {}

  /** GET /v1/admin/telemetry/kpis — the full KPI report for an admin. */
  @Get("kpis")
  @UseGuards(AuthGuard, AdminGuard)
  async getKpis(): Promise<{ success: true; data: KpiReport }> {
    try {
      const data = await this.reports.loadReport();
      return { success: true, data };
    } catch (error) {
      logger.error(LOAD_ERROR_MESSAGE, error);
      throw new InternalServerErrorException({
        code: LOAD_ERROR_CODE,
        message: LOAD_ERROR_MESSAGE,
      });
    }
  }
}
