/**
 * @file apps/backend/src/modules/pivot/nest/pivot.module.ts
 * @description NestJS `@Module` for the pivot status (Epic 40 / Story 40-5).
 *
 * The neutral owner of `PivotStatusService`. It registers its own `PivotRepository`
 * and injects it, with `ActivityService` (from `ActivityModule`), into the status
 * service. It does not import the progression, readers or study modules, so those
 * modules can depend on it without a cycle. Consumers import `PivotModule` and
 * `PivotStatusService` through the pivot barrel (`modules/pivot/index.ts`).
 */
import { Module } from "@nestjs/common";
import { PivotRepository } from "../repositories/PivotRepository.js";
import { createPivotStatusService, PivotStatusService } from "../services/pivotStatus.js";
import { PivotLearnerStateReader } from "../services/PivotLearnerStateReader.js";
import { ActivityModule, ActivityService } from "../../activity/index.js";
import { ReleaseFlagsModule, ReleaseFlagEvaluator } from "../../release-flags/index.js";

@Module({
  imports: [ActivityModule, ReleaseFlagsModule],
  providers: [
    { provide: PivotRepository, useFactory: () => new PivotRepository() },
    {
      provide: PivotLearnerStateReader,
      useFactory: (pivotRepository: PivotRepository) =>
        new PivotLearnerStateReader(pivotRepository),
      inject: [PivotRepository],
    },
    {
      provide: PivotStatusService,
      useFactory: (
        pivotRepository: PivotRepository,
        activityService: ActivityService,
        releaseFlags: ReleaseFlagEvaluator,
      ) => createPivotStatusService({ pivotRepository, activityService, releaseFlags }),
      inject: [PivotRepository, ActivityService, ReleaseFlagEvaluator],
    },
  ],
  exports: [PivotStatusService, PivotLearnerStateReader],
})
export class PivotModule {}
