/**
 * @file apps/backend/src/modules/observability/observability.module.ts
 * @description NestJS `@Module` for the Observability module (Epic 33 /
 * Story 33-4; extended by alerting in 33-5 and client-error capture in 33-8).
 *
 * Wires `MetricsNestController` (`GET /api/v1/metrics`),
 * `ClientErrorsNestController` (`POST /api/v1/client-errors`, public,
 * rate-limited in the shell — Story 33-8), the module's config
 * provider (`OBSERVABILITY_CONFIG`) sourced from
 * `config.observability.metricsToken` — no default secret: unset/empty keeps
 * the metrics surface dark (404) — and `AlertService` (Story 33-5), the
 * in-repo alert evaluator.
 *
 * The alert evaluator reuses the health module's live checks
 * (`HealthService.checkRedis` / `checkTtsCache`) and cached Gemini status
 * (`GeminiHealthMonitor.getStatus`) through Nest DI: `HealthModule` imports
 * here and exports those providers. No relative imports of health-module
 * internals beyond the DI tokens themselves.
 */

import { Module } from "@nestjs/common";
import { config } from "../../shared/config/index.js";
import { HealthModule } from "../health/nest/health.module.js";
import { HealthService } from "../health/services/health.service.js";
import { GeminiHealthMonitor } from "../health/services/gemini-health.monitor.js";
import { ClientErrorsNestController } from "./nest/client-errors-nest.controller.js";
import { MetricsNestController } from "./nest/metrics-nest.controller.js";
import { OBSERVABILITY_CONFIG, type ObservabilityConfig } from "./observability.config.js";
import { AlertService } from "./services/alert.service.js";

@Module({
  imports: [HealthModule],
  controllers: [MetricsNestController, ClientErrorsNestController],
  providers: [
    {
      provide: OBSERVABILITY_CONFIG,
      useFactory: (): ObservabilityConfig => ({
        metricsToken: config.observability.metricsToken,
      }),
    },
    {
      provide: AlertService,
      useFactory: (healthService: HealthService, geminiMonitor: GeminiHealthMonitor) =>
        new AlertService(healthService, geminiMonitor),
      inject: [HealthService, GeminiHealthMonitor],
    },
  ],
})
export class ObservabilityModule {}
