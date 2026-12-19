/**
 * @file apps/backend/src/modules/quiz/nest/quiz.module.ts
 * @description NestJS `@Module` for the Quiz module (Story 24-13 — Quiz +
 * Progression Port).
 *
 * Wires `QuizService` (constructor-injected with `QuizRepository` +
 * `ProgressionService` + `ActivityService` + `ReviewService`) and
 * `SandhiDrillService` (own controller) via `useFactory` providers. `AiModule`
 * supplies the shared `AI_GATEWAY` / `AI_QUOTA` contracts for the feedback
 * route (Epic 34 / Story 34-6); `GuardsModule` the calibrated
 * `OptionalAuthGuard`/`RequireAuthGuard`; `ActivityModule` is imported so
 * `ActivityService` is injected for `quiz_completed` activity-event emission
 * (Story 32-5); `ReviewModule` supplies `ReviewService` for the quiz-failure →
 * review seeding (Epic 35 / Story 35-4, D8 — no cycle: `ReviewModule` does not
 * import `QuizModule`, so a plain module import + factory inject suffices).
 *
 * CIRCULAR-DI (24-13 ADR): `ProgressionService` is built WITHOUT `QuizService`
 * and re-injected once by `ProgressionQuizBridge.onModuleInit`; this module
 * uses `forwardRef(() => ProgressionModule)` + a `forwardRef`-inject into the
 * `QuizService` factory (the referenced provider is always resolved first).
 */

import { Module, forwardRef } from "@nestjs/common";
import { QuizNestController } from "./quiz-nest.controller.js";
import { SandhiDrillNestController } from "./sandhi-drill-nest.controller.js";
import { QuizRepository } from "../repositories/QuizRepository.js";
import { QuizService } from "../services/QuizService.js";
import { SandhiDrillService } from "../strategies/SandhiDrillService.js";
// Value import required — `forwardRef(() => ProgressionService)` reads the
// class at callback time. No runtime cycle: ProgressionService imports QuizService
// as a type only, so the service module is side-effect-free.
import { ProgressionService } from "../../progression/services/ProgressionService.js";
import { LearnerTrackService } from "../../progression/services/LearnerTrackService.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { ActivityModule } from "../../activity/nest/activity.module.js";
import { ActivityService } from "../../activity/index.js";
import { ReviewModule } from "../../review/nest/review.module.js";
import { ReviewService } from "../../review/index.js";
import { AiModule } from "../../ai/index.js";
// Real (non-type) import required — `forwardRef(() => ProgressionModule)` reads
// the class at callback time. ESM hoisting makes the module-level circular
// import safe: the callback only evaluates after both modules are defined.
import { ProgressionModule } from "../../progression/nest/progression.module.js";

@Module({
  imports: [
    GuardsModule,
    AiModule,
    forwardRef(() => ProgressionModule),
    ActivityModule,
    ReviewModule,
  ],
  controllers: [QuizNestController, SandhiDrillNestController],
  providers: [
    { provide: QuizRepository, useFactory: () => new QuizRepository() },
    {
      provide: QuizService,
      // forwardRef in the inject array — the idiomatic Nest circular-DI
      // resolution (24-13 ADR): the factory receives the ProgressionService
      // instance once the cycle resolves. No `setQuizService` setter call.
      // `as never`: Nest's `Provider.inject` type doesn't include
      // ForwardReference, but `resolveParamToken` unwraps it at runtime.
      useFactory: (
        quizRepository: QuizRepository,
        progressionService: ProgressionService,
        activityService: ActivityService,
        reviewService: ReviewService,
        learnerTrackService: LearnerTrackService,
      ) =>
        new QuizService(
          quizRepository,
          progressionService,
          activityService,
          reviewService,
          learnerTrackService,
        ),
      inject: [
        QuizRepository,
        forwardRef(() => ProgressionService) as never,
        ActivityService,
        ReviewService,
        forwardRef(() => LearnerTrackService) as never,
      ],
    },
    { provide: SandhiDrillService, useFactory: () => new SandhiDrillService() },
  ],
  exports: [QuizService],
})
export class QuizModule {}
