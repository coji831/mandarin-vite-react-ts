/**
 * @file apps/backend/src/modules/exam-prep/nest/exam-prep.module.ts
 * @description NestJS `@Module` for HSK exam prep (Epic 46 / Story 46-4). Providers use
 *   `useFactory` + `inject` because tsx/esbuild emits no decorator metadata in the dev loop.
 *   `AiModule` supplies the gateway and quota for the summary (46-8). `GuardsModule` supplies the optional/required auth guards for submit and history (46-5). The seed generator is a
 *   DI token so tests pin it; production draws a random uint32 for a start without a seed.
 */
import { randomInt } from "node:crypto";
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { AiModule, AI_GATEWAY, AI_QUOTA, type IAIGateway } from "../../ai/index.js";
import type { IAIQuota } from "@mandarin/shared-types";
import { ExamAttemptRepository } from "../repositories/ExamAttemptRepository.js";
import { ExamAttemptService } from "../services/ExamAttemptService.js";
import { ExamItemRepository } from "../repositories/ExamItemRepository.js";
import { DefaultSyllabusSource } from "../services/DefaultSyllabusSource.js";
import { ExamMockService } from "../services/ExamMockService.js";
import { ExamSummaryService } from "../services/ExamSummaryService.js";
import {
  EXAM_ATTEMPT_STORE,
  EXAM_ITEM_SOURCE,
  EXAM_SEED_GENERATOR,
  EXAM_SYLLABUS_SOURCE,
  type ExamAttemptStore,
  type ExamItemSource,
  type SeedGenerator,
  type SyllabusSource,
} from "../types/index.js";
import { ExamPrepNestController } from "./exam-prep-nest.controller.js";

@Module({
  imports: [GuardsModule, AiModule],
  controllers: [ExamPrepNestController],
  providers: [
    {
      provide: EXAM_ATTEMPT_STORE,
      useFactory: (): ExamAttemptStore => new ExamAttemptRepository(),
    },
    {
      provide: ExamAttemptService,
      useFactory: (store: ExamAttemptStore) => new ExamAttemptService(store),
      inject: [EXAM_ATTEMPT_STORE],
    },
    { provide: EXAM_ITEM_SOURCE, useFactory: (): ExamItemSource => new ExamItemRepository() },
    {
      provide: EXAM_SYLLABUS_SOURCE,
      useFactory: (): SyllabusSource => new DefaultSyllabusSource(),
    },
    { provide: EXAM_SEED_GENERATOR, useFactory: (): SeedGenerator => () => randomInt(0, 2 ** 32) },
    {
      provide: ExamMockService,
      useFactory: (items: ExamItemSource, syllabus: SyllabusSource, seed: SeedGenerator) =>
        new ExamMockService(items, syllabus, seed),
      inject: [EXAM_ITEM_SOURCE, EXAM_SYLLABUS_SOURCE, EXAM_SEED_GENERATOR],
    },
    {
      provide: ExamSummaryService,
      useFactory: (gateway: IAIGateway, quota: IAIQuota) =>
        new ExamSummaryService({ gateway, quota }),
      inject: [AI_GATEWAY, AI_QUOTA],
    },
  ],
  exports: [ExamMockService],
})
export class ExamPrepModule {}
