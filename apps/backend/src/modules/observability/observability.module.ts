/**
 * @file apps/backend/src/modules/observability/observability.module.ts
 * @description NestJS `@Module` for the Observability module (Epic 33 /
 * Story 33-4; extended by alerting in 33-5 and client-error capture in 33-8).
 *
 * Wires `MetricsNestController` (`GET /api/v1/metrics`) and the module's
 * config provider (`OBSERVABILITY_CONFIG`) sourced from
 * `config.observability.metricsToken` — no default secret: unset/empty keeps
 * the metrics surface dark (404). Self-contained: no cross-module imports.
 */

import { Module } from "@nestjs/common";
import { config } from "../../shared/config/index.js";
import { MetricsNestController } from "./nest/metrics-nest.controller.js";
import { OBSERVABILITY_CONFIG, type ObservabilityConfig } from "./observability.config.js";

@Module({
  controllers: [MetricsNestController],
  providers: [
    {
      provide: OBSERVABILITY_CONFIG,
      useFactory: (): ObservabilityConfig => ({
        metricsToken: config.observability.metricsToken,
      }),
    },
  ],
})
export class ObservabilityModule {}
