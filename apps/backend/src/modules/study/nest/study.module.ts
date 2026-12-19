/**
 * @file apps/backend/src/modules/study/nest/study.module.ts
 * @description NestJS `@Module` for the study module (Epic 35 / Story 35-5).
 *
 * Wires the repository, the simple candidate provider (bound to the
 * `STUDY_CANDIDATE_PROVIDER` seam token), the closed-track composer and the
 * application service via explicit `useFactory` providers (tsx/esbuild emits
 * no decorator metadata in the dev loop).
 *
 * `GuardsModule` supplies `OptionalAuthGuard` + `RequireToneGateGuard` and
 * re-exports `SharedModule`, which resolves the guard's
 * `ToneGatePassRepository` + `ToneGateTokenService` (+ `JwtService`) — no
 * duplicated guard logic in this module. `SharedModule` is also imported
 * directly for the shared Prisma/Redis provider graph.
 */
import { Module } from "@nestjs/common";
import { StudyNestController } from "./study-nest.controller.js";
import { StudyQueueRepository } from "../repositories/StudyQueueRepository.js";
import { StudyQueueCandidateProvider } from "../services/StudyQueueCandidateProvider.js";
import { StudyQueueComposer } from "../services/StudyQueueComposer.js";
import { StudyQueueService } from "../services/StudyQueueService.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { STUDY_CANDIDATE_PROVIDER, type StudyCandidateProvider } from "../types/index.js";
import { ActivityModule } from "../../activity/nest/activity.module.js";
import { ActivityService } from "../../activity/services/ActivityService.js";
import { ProgressionRepository } from "../../progression/repositories/ProgressionRepository.js";
import {
  PivotStatusService,
  createPivotStatusService,
} from "../../progression/services/pivotStatus.js";
import { ReadersRepository } from "../../readers/repositories/ReadersRepository.js";

@Module({
  imports: [GuardsModule, SharedModule, ActivityModule],
  controllers: [StudyNestController],
  providers: [
    { provide: StudyQueueRepository, useFactory: () => new StudyQueueRepository() },
    {
      provide: STUDY_CANDIDATE_PROVIDER,
      useFactory: (repository: StudyQueueRepository) => new StudyQueueCandidateProvider(repository),
      inject: [StudyQueueRepository],
    },
    {
      provide: StudyQueueComposer,
      useFactory: (candidateProvider: StudyCandidateProvider) =>
        new StudyQueueComposer(candidateProvider),
      inject: [STUDY_CANDIDATE_PROVIDER],
    },
    {
      // Epic 40 / Story 40-5: the pivot flag the queue passes to the composer. Built in place
      // from the same repositories as the progression and readers pivot status.
      provide: PivotStatusService,
      useFactory: (activityService: ActivityService) =>
        createPivotStatusService({
          progressionRepository: new ProgressionRepository(),
          readersRepository: new ReadersRepository(),
          activityService,
        }),
      inject: [ActivityService],
    },
    {
      provide: StudyQueueService,
      useFactory: (
        repository: StudyQueueRepository,
        composer: StudyQueueComposer,
        pivotStatus: PivotStatusService,
      ) => new StudyQueueService(repository, composer, pivotStatus),
      inject: [StudyQueueRepository, StudyQueueComposer, PivotStatusService],
    },
  ],
  exports: [StudyQueueService],
})
export class StudyModule {}
