/**
 * @file apps/backend/src/modules/ai/nest/ai.module.ts
 * @description NestJS `@Module` for the AI module (Epic 34).
 *
 * Owns the single AI seam: the server-side flag store (Story 34-2), the
 * `AICallLog` write path and counter store (Story 34-3), the gateway (Story
 * 34-4), the quota contract (Story 34-5), the guest-spend breaker (Story
 * 34-8), outcome/RAG metrics (Story 34-9) and the bearer-guarded cost surface
 * + AI-cost alerts (Story 34-10). Providers are wired via `useFactory` because
 * tsx/esbuild emits no decorator metadata in the dev loop. Consumers inject
 * the exported contracts; the only controller is `GET /api/v1/ai/cost`.
 */

import { Module } from "@nestjs/common";
import { redisClient } from "../../../shared/infrastructure/redis/RedisClient.js";
import { GeminiClient } from "../../../shared/infrastructure/external/GeminiClient.js";
import { config } from "../../../shared/config/index.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { AIFeatureFlagRepository } from "../repositories/ai-feature-flag.repository.js";
import { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import { DbFeatureFlagStore, FeatureFlagStore } from "../services/feature-flag.store.js";
import { QuotaCounterStore, createQuotaCounterStore } from "../services/quota-counter.store.js";
import { AICallLogWriter } from "../services/ai-call-log-writer.service.js";
import { AiBreakerService } from "../services/ai-breaker.service.js";
import { RagMetricsService } from "../services/rag-metrics.service.js";
import { AICostAlertService } from "../services/ai-cost-alert.service.js";
import { AICostService } from "../services/ai-cost.service.js";
import { AICallRetentionService } from "../services/ai-call-retention.service.js";
import { AICostNestController } from "./ai-cost-nest.controller.js";
import {
  MetricsTokenGuard,
  METRICS_TOKEN_CONFIG,
  type MetricsTokenConfig,
} from "../../../nest/guards/metrics-token.guard.js";
import { AI_GATEWAY, AI_QUOTA, type IAIGateway } from "../gateway/ai-gateway.types.js";
import { AIGateway } from "../gateway/ai-gateway.js";
import { GeminiProvider } from "../gateway/gemini-provider.js";
import { QuotaService } from "../services/quota.service.js";
import type { IAIQuota } from "@mandarin/shared-types";

@Module({
  imports: [SharedModule],
  controllers: [AICostNestController],
  providers: [
    { provide: AIFeatureFlagRepository, useFactory: () => new AIFeatureFlagRepository() },
    {
      provide: FeatureFlagStore,
      useFactory: (repository: AIFeatureFlagRepository) => new DbFeatureFlagStore(repository),
      inject: [AIFeatureFlagRepository],
    },
    { provide: AICallLogRepository, useFactory: () => new AICallLogRepository() },
    {
      provide: QuotaCounterStore,
      useFactory: () => createQuotaCounterStore(redisClient.getClient()),
    },
    {
      provide: AiBreakerService,
      useFactory: (flags: FeatureFlagStore, counterStore: QuotaCounterStore) =>
        new AiBreakerService({ flags, counterStore }),
      inject: [FeatureFlagStore, QuotaCounterStore],
    },
    {
      provide: AICallLogWriter,
      useFactory: (
        repository: AICallLogRepository,
        counterStore: QuotaCounterStore,
        breaker: AiBreakerService,
        alerts: AICostAlertService,
      ) =>
        new AICallLogWriter(repository, counterStore, {
          onGuestSpend: (totalMicros, date) => breaker.onGuestSpend(totalMicros, date),
          onRecorded: () => alerts.onCallRecorded(),
        }),
      inject: [AICallLogRepository, QuotaCounterStore, AiBreakerService, AICostAlertService],
    },
    {
      provide: AI_GATEWAY,
      useFactory: (
        flags: FeatureFlagStore,
        writer: AICallLogWriter,
        geminiClient: GeminiClient,
      ): IAIGateway =>
        new AIGateway({
          flags,
          writer,
          createProvider: (config) => new GeminiProvider(geminiClient, config),
        }),
      inject: [FeatureFlagStore, AICallLogWriter, GeminiClient],
    },
    {
      provide: QuotaService,
      useFactory: (flags: FeatureFlagStore, counterStore: QuotaCounterStore) =>
        new QuotaService({ flags, counterStore }),
      inject: [FeatureFlagStore, QuotaCounterStore],
    },
    {
      provide: AI_QUOTA,
      useFactory: (quota: QuotaService): IAIQuota => quota,
      inject: [QuotaService],
    },
    {
      provide: RagMetricsService,
      useFactory: (repository: AICallLogRepository) => new RagMetricsService({ repository }),
      inject: [AICallLogRepository],
    },
    {
      provide: AICostAlertService,
      useFactory: (
        repository: AICallLogRepository,
        flags: FeatureFlagStore,
        counterStore: QuotaCounterStore,
      ) => new AICostAlertService({ repository, flags, counterStore }),
      inject: [AICallLogRepository, FeatureFlagStore, QuotaCounterStore],
    },
    {
      provide: AICostService,
      useFactory: (
        repository: AICallLogRepository,
        flags: FeatureFlagStore,
        counterStore: QuotaCounterStore,
        ragMetrics: RagMetricsService,
        alerts: AICostAlertService,
        breaker: AiBreakerService,
      ) =>
        new AICostService({
          repository,
          flags,
          counterStore,
          ragMetrics,
          alerts,
          breaker,
        }),
      inject: [
        AICallLogRepository,
        FeatureFlagStore,
        QuotaCounterStore,
        RagMetricsService,
        AICostAlertService,
        AiBreakerService,
      ],
    },
    {
      provide: AICallRetentionService,
      useFactory: (repository: AICallLogRepository, flags: FeatureFlagStore) =>
        new AICallRetentionService({ repository, flags }),
      inject: [AICallLogRepository, FeatureFlagStore],
    },
    {
      provide: METRICS_TOKEN_CONFIG,
      useFactory: (): MetricsTokenConfig => ({
        metricsToken: config.observability.metricsToken,
      }),
    },
    MetricsTokenGuard,
  ],
  exports: [
    FeatureFlagStore,
    AIFeatureFlagRepository,
    AICallLogRepository,
    QuotaCounterStore,
    AiBreakerService,
    AICallLogWriter,
    AI_GATEWAY,
    QuotaService,
    AI_QUOTA,
    RagMetricsService,
    AICostAlertService,
    AICostService,
    AICallRetentionService,
  ],
})
export class AiModule {}
