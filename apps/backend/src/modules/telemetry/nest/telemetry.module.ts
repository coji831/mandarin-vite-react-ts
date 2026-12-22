/**
 * @file apps/backend/src/modules/telemetry/nest/telemetry.module.ts
 * @description Epic 47 / Story 47-9: NestJS module for the telemetry KPI endpoint. Imports
 * `GuardsModule` for `AuthGuard` and `AdminGuard`. Providers use `useFactory` + `inject`, as in
 * `ExamPrepModule`, because the dev loop emits no decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { TelemetryReadRepository } from "../repositories/TelemetryReadRepository.js";
import { KpiReportService } from "../services/KpiReportService.js";
import { TelemetryKpiNestController } from "./telemetry-kpi.controller.js";

@Module({
  imports: [GuardsModule],
  controllers: [TelemetryKpiNestController],
  providers: [
    { provide: TelemetryReadRepository, useFactory: () => new TelemetryReadRepository() },
    {
      provide: KpiReportService,
      useFactory: (repository: TelemetryReadRepository) => new KpiReportService(repository),
      inject: [TelemetryReadRepository],
    },
  ],
  exports: [KpiReportService],
})
export class TelemetryModule {}
