/**
 * @file apps/backend/src/modules/mnemonics/nest/mnemonics.module.ts
 * @description NestJS `@Module` for the Mnemonics module (Story 24-8 —
 * Characters + Mnemonics Port). The first consumer of the shared `CacheService`
 * infra (`SharedModule`) and of the calibrated `OptionalAuthGuard` on the Nest
 * shell.
 *
 * Wires `MnemonicsService` (constructor-injected with `MnemonicsRepository` +
 * `IAIGateway` + `IAIQuota` + `CacheService`; `AI_GATEWAY` / `AI_QUOTA` come
 * from `AiModule`, `CacheService` from `SharedModule` — Epic 34 / Story 34-6)
 * via a `useFactory` provider and exports it. `GuardsModule` is imported so the
 * calibrated `OptionalAuthGuard`/`RequireAuthGuard` and their `JwtService`
 * dependency resolve in this module's context.
 */

import { Module } from "@nestjs/common";
import { MnemonicsNestController } from "./mnemonics-nest.controller.js";
import { MnemonicsRepository } from "../repositories/MnemonicsRepository.js";
import { MnemonicsService } from "../services/MnemonicsService.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { CacheService } from "../../../shared/infrastructure/cache/CacheService.js";
import { AiModule, AI_GATEWAY, AI_QUOTA, type IAIGateway } from "../../ai/index.js";
import type { IAIQuota } from "@mandarin/shared-types";

@Module({
  imports: [SharedModule, GuardsModule, AiModule],
  controllers: [MnemonicsNestController],
  providers: [
    { provide: MnemonicsRepository, useFactory: () => new MnemonicsRepository() },
    {
      provide: MnemonicsService,
      useFactory: (
        repository: MnemonicsRepository,
        aiGateway: IAIGateway,
        quota: IAIQuota,
        cacheService: CacheService,
      ) => new MnemonicsService(repository, aiGateway, quota, cacheService),
      inject: [MnemonicsRepository, AI_GATEWAY, AI_QUOTA, CacheService],
    },
  ],
  exports: [MnemonicsService],
})
export class MnemonicsModule {}
