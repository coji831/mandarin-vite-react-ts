/**
 * @file apps/backend/src/modules/bridge/nest/bridge.module.ts
 * @description NestJS `@Module` for the path-switch bridge (Epic 41 / Story 41-4).
 *
 * Wires `BridgeConfirmService` with `BridgeRepository`, `LearnerTrackService` (the sole track
 * writer, imported from the progression module) and a `CarryoverWeightService` (Epic 48 / Story 48-2:
 * the stored carryover weight both the read and the confirm apply). The weight service is built here
 * over the same repository rather than by importing `CarryoverWeightModule`: an import would move the
 * carryover route earlier in the module scan and change the admin route order pinned by
 * `tests/admin-route-matrix.test.ts`. `GuardsModule` supplies `OptionalAuthGuard`. Uses `useFactory` +
 * `@Inject()` because tsx/esbuild emits no decorator metadata in the dev loop.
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
import { CarryoverWeightService } from "../../carryover-weight/index.js";
import { CarryoverWeightRepository } from "../../carryover-weight/repositories/carryover-weight.repository.js";
import { ReleaseFlagsModule } from "../../release-flags/index.js";

@Module({
  imports: [GuardsModule, ProgressionModule, ReleaseFlagsModule],
  controllers: [BridgeNestController],
  providers: [
    {
      provide: BridgeRepository,
      useFactory: () => new BridgeRepository(),
    },
    {
      provide: CarryoverWeightService,
      useFactory: () => new CarryoverWeightService(new CarryoverWeightRepository()),
    },
    {
      provide: BridgeConfirmService,
      useFactory: (
        repository: BridgeRepository,
        learnerTrackService: LearnerTrackService,
        carryoverWeightService: CarryoverWeightService,
      ) => new BridgeConfirmService(repository, learnerTrackService, carryoverWeightService),
      inject: [BridgeRepository, LearnerTrackService, CarryoverWeightService],
    },
    {
      provide: BridgeCarryoverService,
      useFactory: (repository: BridgeRepository, carryoverWeightService: CarryoverWeightService) =>
        new BridgeCarryoverService(repository, carryoverWeightService),
      inject: [BridgeRepository, CarryoverWeightService],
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
