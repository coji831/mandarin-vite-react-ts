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
import { ActivityModule, ActivityService } from "../../activity/index.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { CacheService } from "../../../shared/infrastructure/cache/CacheService.js";
import { ReviewRepository } from "../../review/index.js";
import { ActivityStudyReads } from "../../activity/index.js";
import { ExamAttemptTimeReader } from "../../exam-prep/index.js";
import { ReadersRepository, ReadingSessionTimeReader } from "../../readers/index.js";
import { StudyActivityReader } from "../../progress/index.js";
import {
  AiModule,
  AI_GATEWAY,
  AI_QUOTA,
  AICallLogWriter,
  QuotaCounterStore,
  type IAIGateway,
} from "../../ai/index.js";
import {
  DeterministicRetriever,
  GrammarContentRepository,
  WordContentRepository,
} from "../../retrieval/index.js";
import type { Retriever } from "../../retrieval/index.js";
import type { IAIQuota } from "@mandarin/shared-types";
import { AssistantNestController } from "./assistant-nest.controller.js";
import { AssistantTurnsController } from "./assistant-turns.controller.js";
import { AssistantTurnService } from "../services/AssistantTurnService.js";
import { AssistantToolRunner } from "../services/assistant-tools.js";
import { LearnerContextBuilder } from "../services/LearnerContextBuilder.js";
import { LearnerContextRepository } from "../repositories/LearnerContextRepository.js";
import { StudyQueueRepository } from "../../study/index.js";
import {
  AssistantModelAdapter,
  FakeAssistantModelAdapter,
} from "../services/assistant-model.adapter.js";
import { TurnEventBuffer, createTurnEventBuffer } from "../services/turn-event-buffer.js";
import {
  ConversationMemoryStore,
  createConversationMemoryStore,
} from "../services/conversation-memory.store.js";
import { redisClient } from "../../../shared/infrastructure/redis/RedisClient.js";
import { ExplainCacheRepository } from "../repositories/ExplainCacheRepository.js";
import { ExplainSubjectRepository } from "../repositories/ExplainSubjectRepository.js";
import { AssistantFeedbackRepository } from "../repositories/AssistantFeedbackRepository.js";
import { ExplainService, createExplainService } from "../services/ExplainService.js";
import {
  AssistantFeedbackService,
  createAssistantFeedbackService,
} from "../services/AssistantFeedbackService.js";
import type { ExplainOutcomeRecorder } from "../types/explain.js";
import type { AssistantFeedbackStore } from "../types/feedback.js";
import { StudiedSetLoader } from "../services/StudiedSetLoader.js";
import { ContentGuardian } from "../types/guardian.js";
import {
  GenerateContentService,
  createGenerateContentService,
} from "../services/GenerateContentService.js";
import { DailyPlanWordPoolRepository } from "../repositories/DailyPlanWordPoolRepository.js";
import { DailyPlanService, createDailyPlanService } from "../services/DailyPlanService.js";
import {
  DailyStepListService,
  createDailyStepListService,
} from "../services/DailyStepListService.js";
import { C17JudgeService, createC17JudgeService } from "../services/C17JudgeService.js";
import { C17_JUDGE_DEFAULT_DAILY_CALL_CAP } from "../types/c17-judge.js";
import { NudgePreferenceRepository } from "../repositories/NudgePreferenceRepository.js";
import { NudgePreferenceService } from "../services/NudgePreferenceService.js";
import { StoreLearnerTimeZoneSource, StoreNudgeOptInSource } from "../services/nudge-sources.js";
import { NudgePreferenceNestController } from "./nudge-preference-nest.controller.js";

@Module({
  imports: [SharedModule, GuardsModule, AiModule, ActivityModule],
  controllers: [AssistantNestController, AssistantTurnsController, NudgePreferenceNestController],
  providers: [
    {
      provide: TurnEventBuffer,
      useFactory: () => createTurnEventBuffer(redisClient.getClient()),
    },
    { provide: AssistantModelAdapter, useFactory: () => new FakeAssistantModelAdapter() },
    {
      provide: ConversationMemoryStore,
      useFactory: () => createConversationMemoryStore(redisClient.getClient()),
    },
    {
      provide: LearnerContextRepository,
      useFactory: (activity: ActivityService) =>
        new LearnerContextRepository(new StudyQueueRepository(), activity),
      inject: [ActivityService],
    },
    {
      provide: LearnerContextBuilder,
      useFactory: (repository: LearnerContextRepository) =>
        new LearnerContextBuilder({
          studyRows: repository,
          scope: repository,
          signals: repository,
        }),
      inject: [LearnerContextRepository],
    },
    {
      provide: AssistantTurnService,
      useFactory: (
        buffer: TurnEventBuffer,
        model: AssistantModelAdapter,
        memory: ConversationMemoryStore,
        quota: IAIQuota,
        learnerContext: LearnerContextBuilder,
        tools: AssistantToolRunner,
        activity: ActivityService,
      ) =>
        new AssistantTurnService({ buffer, model, memory, quota, learnerContext, tools, activity }),
      inject: [
        TurnEventBuffer,
        AssistantModelAdapter,
        ConversationMemoryStore,
        AI_QUOTA,
        LearnerContextBuilder,
        AssistantToolRunner,
        ActivityService,
      ],
    },
    { provide: WordContentRepository, useFactory: () => new WordContentRepository() },
    { provide: GrammarContentRepository, useFactory: () => new GrammarContentRepository() },
    {
      provide: DeterministicRetriever,
      useFactory: (words: WordContentRepository, grammar: GrammarContentRepository) =>
        new DeterministicRetriever(words, grammar),
      inject: [WordContentRepository, GrammarContentRepository],
    },
    {
      provide: AssistantToolRunner,
      useFactory: (retriever: DeterministicRetriever) => new AssistantToolRunner(retriever),
      inject: [DeterministicRetriever],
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
        outcomes: ExplainOutcomeRecorder,
      ) => createExplainService({ retriever, cache, subjects, gateway, quota, outcomes }),
      inject: [
        DeterministicRetriever,
        ExplainCacheRepository,
        ExplainSubjectRepository,
        AI_GATEWAY,
        AI_QUOTA,
        AICallLogWriter,
      ],
    },
    { provide: AssistantFeedbackRepository, useFactory: () => new AssistantFeedbackRepository() },
    {
      provide: AssistantFeedbackService,
      useFactory: (store: AssistantFeedbackStore) => createAssistantFeedbackService(store),
      inject: [AssistantFeedbackRepository],
    },
    {
      provide: StudiedSetLoader,
      useFactory: (rows: LearnerContextRepository) => new StudiedSetLoader(rows),
      inject: [LearnerContextRepository],
    },
    { provide: ContentGuardian, useFactory: () => new ContentGuardian() },
    {
      provide: C17JudgeService,
      useFactory: (gateway: IAIGateway, counter: QuotaCounterStore) =>
        createC17JudgeService({
          gateway,
          counter,
          dailyCallCap: C17_JUDGE_DEFAULT_DAILY_CALL_CAP,
        }),
      inject: [AI_GATEWAY, QuotaCounterStore],
    },
    {
      provide: GenerateContentService,
      useFactory: (
        studiedSet: StudiedSetLoader,
        words: WordContentRepository,
        grammar: GrammarContentRepository,
        guardian: ContentGuardian,
        gateway: IAIGateway,
        quota: IAIQuota,
        judge: C17JudgeService,
      ) =>
        createGenerateContentService({
          studiedSet,
          words,
          grammar,
          guardian,
          gateway,
          quota,
          judge,
        }),
      inject: [
        StudiedSetLoader,
        WordContentRepository,
        GrammarContentRepository,
        ContentGuardian,
        AI_GATEWAY,
        AI_QUOTA,
        C17JudgeService,
      ],
    },
    { provide: NudgePreferenceRepository, useFactory: () => new NudgePreferenceRepository() },
    {
      provide: NudgePreferenceService,
      useFactory: (store: NudgePreferenceRepository) => new NudgePreferenceService(store),
      inject: [NudgePreferenceRepository],
    },
    { provide: ReviewRepository, useFactory: () => new ReviewRepository() },
    { provide: DailyPlanWordPoolRepository, useFactory: () => new DailyPlanWordPoolRepository() },
    {
      provide: DailyPlanService,
      useFactory: (
        reviews: ReviewRepository,
        wordPool: DailyPlanWordPoolRepository,
        studiedSet: StudiedSetLoader,
        cache: CacheService,
        gateway: IAIGateway,
        quota: IAIQuota,
        preferences: NudgePreferenceRepository,
      ) =>
        createDailyPlanService({
          reviews,
          wordPool,
          studiedSet,
          cache,
          gateway,
          quota,
          optIn: new StoreNudgeOptInSource(preferences),
          timeZone: new StoreLearnerTimeZoneSource(preferences),
        }),
      inject: [
        ReviewRepository,
        DailyPlanWordPoolRepository,
        StudiedSetLoader,
        CacheService,
        AI_GATEWAY,
        AI_QUOTA,
        NudgePreferenceRepository,
      ],
    },
    {
      provide: DailyStepListService,
      useFactory: (
        reviews: ReviewRepository,
        wordPool: DailyPlanWordPoolRepository,
        studiedSet: StudiedSetLoader,
      ) =>
        createDailyStepListService({
          reviews,
          wordPool,
          studiedSet,
          readers: new ReadersRepository(),
          studyActivity: new StudyActivityReader({
            events: new ActivityStudyReads(),
            exams: new ExamAttemptTimeReader(),
            readings: new ReadingSessionTimeReader(),
          }),
        }),
      inject: [ReviewRepository, DailyPlanWordPoolRepository, StudiedSetLoader],
    },
  ],
  exports: [
    ExplainService,
    AssistantFeedbackService,
    GenerateContentService,
    DailyPlanService,
    DailyStepListService,
  ],
})
export class AssistantModule {}
