/**
 * @file apps/backend/src/modules/ai/nest/ai.module.ts
 * @description NestJS `@Module` for the AI module (Epic 34).
 *
 * Owns the single AI seam: the server-side flag store (Story 34-2), the
 * `AICallLog` write path and counter store (Story 34-3), the gateway (Story
 * 34-4) and the quota contract (Story 34-5). Providers are wired via
 * `useFactory` because tsx/esbuild emits no decorator metadata in the dev
 * loop. No controllers; consumers inject the exported contracts.
 */

import { Module } from "@nestjs/common";
import { redisClient } from "../../../shared/infrastructure/redis/RedisClient.js";
import { GeminiClient } from "../../../shared/infrastructure/external/GeminiClient.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { AIFeatureFlagRepository } from "../repositories/ai-feature-flag.repository.js";
import { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import { DbFeatureFlagStore, FeatureFlagStore } from "../services/feature-flag.store.js";
import { QuotaCounterStore, createQuotaCounterStore } from "../services/quota-counter.store.js";
import { AICallLogWriter } from "../services/ai-call-log-writer.service.js";
import { AiBreakerService } from "../services/ai-breaker.service.js";
import { AI_GATEWAY, AI_QUOTA, type IAIGateway } from "../gateway/ai-gateway.types.js";
import { AIGateway } from "../gateway/ai-gateway.js";
import { GeminiProvider } from "../gateway/gemini-provider.js";
import { QuotaService } from "../services/quota.service.js";
import type { IAIQuota } from "@mandarin/shared-types";

@Module({
  imports: [SharedModule],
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
      ) =>
        new AICallLogWriter(repository, counterStore, {
          onGuestSpend: (totalMicros, date) => breaker.onGuestSpend(totalMicros, date),
        }),
      inject: [AICallLogRepository, QuotaCounterStore, AiBreakerService],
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
  ],
})
export class AiModule {}
