/**
 * @file apps/backend/src/modules/health/nest/health.module.ts
 * @description NestJS `@Module` for the Health module (Epic 33 / Story 33-3;
 * originally Story 24-10 — Audio + Health Port).
 *
 * Wires `HealthNestController` (serves `GET /api/v1/live`, `/api/v1/ready`
 * and the legacy `/api/v1/health` alias), `HealthService` (live redis /
 * database / GCS-ttsCache checks) and `GeminiHealthMonitor` (low-frequency
 * cached Gemini check).
 *
 * Dependencies come from `SharedModule` (which re-exports `DatabaseModule` →
 * `PrismaClient` and provides `GCSClient`, `GeminiService`); the shared Redis
 * singleton is provided locally as the `RedisClient` token via `useFactory`.
 * No cross-module imports — the health module no longer depends on
 * `AudioModule` (legacy `services.tts` is the GCS TTS-cache probe).
 */

import { Module } from "@nestjs/common";
import { HealthNestController } from "./health-nest.controller.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { PrismaClient } from "../../../nest/shared/database.module.js";
import { RedisClient, redisClient } from "../../../shared/infrastructure/redis/RedisClient.js";
import { GCSClient } from "../../../shared/infrastructure/external/GCSClient.js";
import { GeminiService } from "../../../shared/infrastructure/external/GeminiService.js";
import { HealthService } from "../services/health.service.js";
import { GeminiHealthMonitor } from "../services/gemini-health.monitor.js";

@Module({
  imports: [SharedModule],
  controllers: [HealthNestController],
  providers: [
    // Provide the shared Redis singleton as the `RedisClient` token so
    // HealthService can read the raw ioredis client for the live ping.
    { provide: RedisClient, useFactory: () => redisClient },
    {
      provide: HealthService,
      useFactory: (redis: RedisClient, prisma: InstanceType<typeof PrismaClient>, gcs: GCSClient) =>
        new HealthService(redis, prisma, gcs),
      inject: [RedisClient, PrismaClient, GCSClient],
    },
    {
      provide: GeminiHealthMonitor,
      useFactory: (geminiService: GeminiService) => new GeminiHealthMonitor(geminiService),
      inject: [GeminiService],
    },
  ],
  // Exported for the observability alert evaluator (Story 33-5): it reuses the
  // live redis/ttsCache checks and the cached Gemini status through Nest DI.
  exports: [HealthService, GeminiHealthMonitor],
})
export class HealthModule {}
