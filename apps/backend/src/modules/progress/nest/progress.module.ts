/**
 * @file apps/backend/src/modules/progress/nest/progress.module.ts
 * @description NestJS `@Module` for the Progress summary (Epic 53 / Story 53-2). Providers use `useFactory` + `inject`
 *   because the dev loop emits no decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { ActivityStudyReads } from "../../activity/index.js";
import { ExamAttemptTimeReader } from "../../exam-prep/index.js";
import { ReadingSessionTimeReader } from "../../readers/index.js";
import { ProgressNestController } from "./progress-nest.controller.js";
import { ProgressSummaryRepository } from "../repositories/ProgressSummaryRepository.js";
import { ProgressSummaryService } from "../services/ProgressSummaryService.js";
import { StudyActivityReader } from "../services/StudyActivityReader.js";

@Module({
  imports: [GuardsModule],
  controllers: [ProgressNestController],
  providers: [
    { provide: ProgressSummaryRepository, useFactory: () => new ProgressSummaryRepository() },
    {
      provide: ProgressSummaryService,
      useFactory: (repository: ProgressSummaryRepository) => {
        const events = new ActivityStudyReads();
        const study = new StudyActivityReader({
          events,
          exams: new ExamAttemptTimeReader(),
          readings: new ReadingSessionTimeReader(),
        });
        return new ProgressSummaryService({ repository, study, events });
      },
      inject: [ProgressSummaryRepository],
    },
  ],
})
export class ProgressModule {}
