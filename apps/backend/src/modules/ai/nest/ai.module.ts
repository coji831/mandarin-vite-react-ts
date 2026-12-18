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
import { AI_GATEWAY, type IAIGateway } from "../gateway/ai-gateway.types.js";
import { AIGateway } from "../gateway/ai-gateway.js";
import { GeminiProvider } from "../gateway/gemini-provider.js";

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
      provide: AICallLogWriter,
      useFactory: (repository: AICallLogRepository, counterStore: QuotaCounterStore) =>
        new AICallLogWriter(repository, counterStore),
      inject: [AICallLogRepository, QuotaCounterStore],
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
  ],
  exports: [
    FeatureFlagStore,
    AIFeatureFlagRepository,
    AICallLogRepository,
    QuotaCounterStore,
    AICallLogWriter,
    AI_GATEWAY,
  ],
})
export class AiModule {}
