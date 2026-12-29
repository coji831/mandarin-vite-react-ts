/**
 * @file apps/backend/src/modules/speaking-guardrail/nest/speaking-guardrail.module.ts
 * @description NestJS `@Module` for the speaking guardrail (Epic 37 / Stories 37-2, 37-3).
 * Builds the repository and service via `useFactory` (tsx/esbuild emits no
 * decorator metadata in the dev loop); `GuardsModule` supplies `RequireAuthGuard`,
 * `ProgressionModule` supplies `LearnerTrackService` and `ActivityModule`
 * supplies `ActivityService` (goal-router module pattern). SRS and reading
 * activity are read through the review and readers barrels.
 */
import { Module } from "@nestjs/common";
import { SpeakingGuardrailNestController } from "./speaking-guardrail-nest.controller.js";
import { SpeakingGuardrailRepository } from "../repositories/SpeakingGuardrailRepository.js";
import { SpeakingGuardrailService } from "../services/SpeakingGuardrailService.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { ReleaseFlagsModule } from "../../release-flags/index.js";
import { ActivityService } from "../../activity/index.js";
import { ActivityModule } from "../../activity/nest/activity.module.js";
import { LearnerTrackService } from "../../progression/index.js";
import { ProgressionModule } from "../../progression/nest/progression.module.js";
import { ActivityStudyReads } from "../../activity/index.js";
import { ExamAttemptTimeReader } from "../../exam-prep/index.js";
import { ReadingSessionTimeReader } from "../../readers/index.js";
import { StudyActivityReader } from "../../progress/index.js";

@Module({
  imports: [GuardsModule, ProgressionModule, ActivityModule, ReleaseFlagsModule],
  controllers: [SpeakingGuardrailNestController],
  providers: [
    { provide: SpeakingGuardrailRepository, useFactory: () => new SpeakingGuardrailRepository() },
    {
      provide: SpeakingGuardrailService,
      useFactory: (
        repository: SpeakingGuardrailRepository,
        learnerTrack: LearnerTrackService,
        activity: ActivityService,
      ) =>
        new SpeakingGuardrailService(repository, {
          learnerTrack,
          activity,
          learningActivity: new StudyActivityReader({
            events: new ActivityStudyReads(),
            exams: new ExamAttemptTimeReader(),
            readings: new ReadingSessionTimeReader(),
          }),
        }),
      inject: [SpeakingGuardrailRepository, LearnerTrackService, ActivityService],
    },
  ],
  exports: [SpeakingGuardrailService],
})
export class SpeakingGuardrailModule {}
