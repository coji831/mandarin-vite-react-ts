/**
 * @file apps/backend/src/modules/bridge/nest/bridge.module.ts
 * @description NestJS `@Module` for the path-switch bridge (Epic 41 / Story 41-4).
 *
 * Wires `BridgeConfirmService` with `BridgeRepository` and `LearnerTrackService` (the sole track
 * writer, imported from the progression module). `GuardsModule` supplies `OptionalAuthGuard`.
 * Uses `useFactory` + `@Inject()` because tsx/esbuild emits no decorator metadata in the dev loop.
 */
import { Module } from "@nestjs/common";
import { BridgeNestController } from "./bridge-nest.controller.js";
import { BridgeConfirmService } from "../services/BridgeConfirmService.js";
import { BridgeItemCompleteService } from "../services/BridgeItemCompleteService.js";
import { BridgeCarryoverService } from "../services/BridgeCarryoverService.js";
import { BridgeQueueService } from "../services/BridgeQueueService.js";
import { BridgeRepository } from "../repositories/BridgeRepository.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { LearnerTrackService } from "../../progression/index.js";
import { ProgressionModule } from "../../progression/nest/progression.module.js";

@Module({
  imports: [GuardsModule, ProgressionModule],
  controllers: [BridgeNestController],
  providers: [
    {
      provide: BridgeRepository,
      useFactory: () => new BridgeRepository(),
    },
    {
      provide: BridgeConfirmService,
      useFactory: (repository: BridgeRepository, learnerTrackService: LearnerTrackService) =>
        new BridgeConfirmService(repository, learnerTrackService),
      inject: [BridgeRepository, LearnerTrackService],
    },
    {
      provide: BridgeCarryoverService,
      useFactory: (repository: BridgeRepository) => new BridgeCarryoverService(repository),
      inject: [BridgeRepository],
    },
    {
      provide: BridgeQueueService,
      useFactory: (repository: BridgeRepository) => new BridgeQueueService(repository),
      inject: [BridgeRepository],
    },
    {
      provide: BridgeItemCompleteService,
      useFactory: (repository: BridgeRepository) => new BridgeItemCompleteService(repository),
      inject: [BridgeRepository],
    },
  ],
  exports: [
    BridgeConfirmService,
    BridgeItemCompleteService,
    BridgeCarryoverService,
    BridgeQueueService,
  ],
})
export class BridgeModule {}
