/**
 * @file apps/backend/src/modules/telemetry/nest/telemetry.module.ts
 * @description Epic 47 / Story 47-9: NestJS module for the telemetry KPI endpoint. Imports
 * `GuardsModule` for `AuthGuard` and `AdminGuard`. Providers use `useFactory` + `inject`, as in
 * `ExamPrepModule`, because the dev loop emits no decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { PivotLearnerStateReader, PivotModule } from "../../pivot/index.js";
import { TelemetryReadRepository } from "../repositories/TelemetryReadRepository.js";
import { KpiReportService } from "../services/KpiReportService.js";
import { TelemetryKpiNestController } from "./telemetry-kpi.controller.js";

@Module({
  imports: [GuardsModule, PivotModule],
  controllers: [TelemetryKpiNestController],
  providers: [
    { provide: TelemetryReadRepository, useFactory: () => new TelemetryReadRepository() },
    {
      provide: KpiReportService,
      useFactory: (repository: TelemetryReadRepository, pivotLearners: PivotLearnerStateReader) =>
        new KpiReportService(repository, pivotLearners),
      inject: [TelemetryReadRepository, PivotLearnerStateReader],
    },
  ],
  exports: [KpiReportService],
})
export class TelemetryModule {}
