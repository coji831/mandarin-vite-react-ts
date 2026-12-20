/**
 * @file apps/backend/src/modules/assistant/nest/assistant.module.ts
 * @description NestJS `@Module` for the assistant surface (Epic 42 / Story 42-6). Wires the
 *   route-agnostic `ExplainService` (story 42-5) with its retriever, cache, subject and AI seams,
 *   and the `AssistantFeedbackService` (story 42-6). Providers use `useFactory` because
 *   tsx/esbuild emits no decorator metadata in the dev loop, as in the mnemonics module.
 *   `GuardsModule` resolves the calibrated guards' `JwtService`; `AiModule` exports `AI_GATEWAY`
 *   and `AI_QUOTA`.
 */

import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { AiModule, AI_GATEWAY, AI_QUOTA, type IAIGateway } from "../../ai/index.js";
import { DeterministicRetriever, WordContentRepository } from "../../retrieval/index.js";
import type { Retriever } from "../../retrieval/index.js";
import type { IAIQuota } from "@mandarin/shared-types";
import { AssistantNestController } from "./assistant-nest.controller.js";
import { ExplainCacheRepository } from "../repositories/ExplainCacheRepository.js";
import { ExplainSubjectRepository } from "../repositories/ExplainSubjectRepository.js";
import { AssistantFeedbackRepository } from "../repositories/AssistantFeedbackRepository.js";
import { ExplainService, createExplainService } from "../services/ExplainService.js";
import {
  AssistantFeedbackService,
  createAssistantFeedbackService,
} from "../services/AssistantFeedbackService.js";
import type { AssistantFeedbackStore } from "../types/feedback.js";

@Module({
  imports: [GuardsModule, AiModule],
  controllers: [AssistantNestController],
  providers: [
    { provide: WordContentRepository, useFactory: () => new WordContentRepository() },
    {
      provide: DeterministicRetriever,
      useFactory: (source: WordContentRepository) => new DeterministicRetriever(source),
      inject: [WordContentRepository],
    },
    { provide: ExplainCacheRepository, useFactory: () => new ExplainCacheRepository() },
    { provide: ExplainSubjectRepository, useFactory: () => new ExplainSubjectRepository() },
    {
      provide: ExplainService,
      useFactory: (
        retriever: Retriever,
        cache: ExplainCacheRepository,
        subjects: ExplainSubjectRepository,
        gateway: IAIGateway,
        quota: IAIQuota,
      ) => createExplainService({ retriever, cache, subjects, gateway, quota }),
      inject: [
        DeterministicRetriever,
        ExplainCacheRepository,
        ExplainSubjectRepository,
        AI_GATEWAY,
        AI_QUOTA,
      ],
    },
    { provide: AssistantFeedbackRepository, useFactory: () => new AssistantFeedbackRepository() },
    {
      provide: AssistantFeedbackService,
      useFactory: (store: AssistantFeedbackStore) => createAssistantFeedbackService(store),
      inject: [AssistantFeedbackRepository],
    },
  ],
  exports: [ExplainService, AssistantFeedbackService],
})
export class AssistantModule {}
