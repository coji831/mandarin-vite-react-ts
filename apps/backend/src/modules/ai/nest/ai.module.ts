/**
 * @file apps/backend/src/modules/ai/nest/ai.module.ts
 * @description NestJS `@Module` for the AI module (Epic 34).
 *
 * Owns the single AI seam: the server-side flag store (Story 34-2), the
 * `AICallLog` write path, the gateway and the quota contract. Providers are
 * wired via `useFactory` because tsx/esbuild emits no decorator metadata in
 * the dev loop. No controllers and no cross-module imports; consumers inject
 * the exported contracts.
 */

import { Module } from "@nestjs/common";
import { AIFeatureFlagRepository } from "../repositories/ai-feature-flag.repository.js";
import { DbFeatureFlagStore, FeatureFlagStore } from "../services/feature-flag.store.js";

@Module({
  providers: [
    { provide: AIFeatureFlagRepository, useFactory: () => new AIFeatureFlagRepository() },
    {
      provide: FeatureFlagStore,
      useFactory: (repository: AIFeatureFlagRepository) => new DbFeatureFlagStore(repository),
      inject: [AIFeatureFlagRepository],
    },
  ],
  exports: [FeatureFlagStore, AIFeatureFlagRepository],
})
export class AiModule {}
