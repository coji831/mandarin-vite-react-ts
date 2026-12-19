/**
 * @file apps/backend/src/modules/readers/nest/readers.module.ts
 * @description NestJS `@Module` for the Readers module (Story 24-12 — Readers
 * Port). The largest port (11 routes; SegmenterService/PassageGenerationService/
 * ReadersAudioService + the shared daily AI quota via `AiModule`).
 *
 * Wires the five services (`ReadersService` + its deps `ReadersRepository`,
 * `SegmenterService`, `PassageGenerationService`, `ReadersAudioService`) as
 * `useFactory` providers. `SharedModule` supplies `CacheService`; `AiModule`
 * supplies `AI_GATEWAY` / `AI_QUOTA` (Epic 34 / Story 34-6); `GuardsModule` the
 * calibrated `OptionalAuthGuard`/`RequireAuthGuard`; `AudioModule` the
 * `AudioService` facade + `AUDIO_PASSAGE_PATHS`. The daily AI gate is
 * `IAIQuota.consume`; `ReadersService.checkStorageLimit` keeps the
 * MAX_USER_PASSAGES storage cap. `useFactory` +
 * `@Inject()` (not auto constructor-param injection) because tsx/esbuild emits
 * no decorator metadata in the dev loop; the compiled tsc build gets metadata
 * for free.
 */

import { Module } from "@nestjs/common";
import { ReadersNestController } from "./readers-nest.controller.js";
import { ReadersRepository } from "../repositories/ReadersRepository.js";
import { ReadersService } from "../services/ReadersService.js";
import { SegmenterService } from "../services/SegmenterService.js";
import { PassageGenerationService } from "../services/PassageGenerationService.js";
import { ReadersAudioService } from "../services/ReadersAudioService.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { AudioModule, AUDIO_PASSAGE_PATHS } from "../../audio/nest/audio.module.js";
import { AudioService } from "../../audio/services/AudioService.js";
import { CacheService } from "../../../shared/infrastructure/cache/CacheService.js";
import { AiModule, AI_GATEWAY, AI_QUOTA, type IAIGateway } from "../../ai/index.js";
import { PIVOT_SIGNAL, createPivotSignal, type PivotSignal } from "../services/pivotSignal.js";
import { LearnerTrackService } from "../../progression/index.js";
import { ProgressionRepository } from "../../progression/repositories/ProgressionRepository.js";
import { createPivotStatusService } from "../../progression/services/pivotStatus.js";
import { ReviewRepository } from "../../review/index.js";
import { ActivityModule } from "../../activity/nest/activity.module.js";
import { ActivityService } from "../../activity/services/ActivityService.js";
import type { IAIQuota } from "@mandarin/shared-types";

@Module({
  // ActivityModule supplies `ActivityService` for the reveal-tap route (Epic 40 / Story 40-4).
  imports: [SharedModule, GuardsModule, AudioModule, AiModule, ActivityModule],
  controllers: [ReadersNestController],
  providers: [
    { provide: ReadersRepository, useFactory: () => new ReadersRepository() },
    // Epic 40 / Story 40-5: the pivot signal is the real pivot status (track + audio_spoken
    // evidence). Built in place: ProgressionModule imports this module, so it cannot be imported.
    {
      provide: PIVOT_SIGNAL,
      useFactory: (readersRepository: ReadersRepository, activityService: ActivityService) =>
        createPivotSignal(
          createPivotStatusService({
            progressionRepository: new ProgressionRepository(),
            readersRepository,
            activityService,
          }),
        ),
      inject: [ReadersRepository, ActivityService],
    },
    {
      provide: PassageGenerationService,
      useFactory: (aiGateway: IAIGateway) => new PassageGenerationService(aiGateway),
      inject: [AI_GATEWAY],
    },
    {
      provide: SegmenterService,
      useFactory: (cacheService: CacheService) => new SegmenterService(cacheService),
      inject: [CacheService],
    },
    {
      provide: ReadersAudioService,
      useFactory: (
        audioService: AudioService,
        passagePathHelpers: {
          passageHashFor(texts: string[]): string;
          passagePath(hash: string, index: number): string;
        },
      ) => new ReadersAudioService(audioService, passagePathHelpers),
      inject: [AudioService, AUDIO_PASSAGE_PATHS],
    },
    // Epic 39 / Story 39-2: the learner's track is read from the progression module's
    // service. Built here, not imported as ProgressionModule, which already imports this module.
    { provide: LearnerTrackService, useFactory: () => new LearnerTrackService() },
    // Epic 39 / Story 39-3 save path: the review repository (no constructor deps) queues a
    // saved word on the same `SrsCardState` table the review screen uses. No second store.
    { provide: ReviewRepository, useFactory: () => new ReviewRepository() },
    {
      provide: ReadersService,
      useFactory: (
        repository: ReadersRepository,
        passageGenService: PassageGenerationService,
        segmenterService: SegmenterService,
        cacheService: CacheService,
        readersAudioService: ReadersAudioService,
        aiQuota: IAIQuota,
        learnerTrackService: LearnerTrackService,
        pivotSignal: PivotSignal,
        reviewRepository: ReviewRepository,
      ) =>
        new ReadersService(
          repository,
          passageGenService,
          segmenterService,
          cacheService,
          readersAudioService,
          aiQuota,
          learnerTrackService,
          pivotSignal,
          reviewRepository,
        ),
      inject: [
        ReadersRepository,
        PassageGenerationService,
        SegmenterService,
        CacheService,
        ReadersAudioService,
        AI_QUOTA,
        LearnerTrackService,
        PIVOT_SIGNAL,
        ReviewRepository,
      ],
    },
  ],
  exports: [ReadersService],
})
export class ReadersModule {}
