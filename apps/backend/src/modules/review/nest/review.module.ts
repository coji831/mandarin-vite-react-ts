/**
 * @file apps/backend/src/modules/review/nest/review.module.ts
 * @description NestJS `@Module` for the Review module (Story 24-11 — Review
 * Port + SRS Schema).
 *
 * Wires `ReviewService` (constructor-injected with `ReviewRepository`, which
 * reads/writes the absorbed additive `SrsCardState` table, + `ActivityService`)
 * via a `useFactory` provider and exports it. `GuardsModule` is imported so the
 * calibrated `RequireAuthGuard` and its `JwtService` dependency resolve in this
 * module's context; `ActivityModule` is imported so `ActivityService` is
 * injected for `review_rating` activity-event emission (Story 32-5).
 * `SharedModule` is NOT imported — the service/repository self-import the
 * shared Prisma singleton (no external/cache/gemini deps).
 */

import { Module } from "@nestjs/common";
import { ReviewNestController } from "./review-nest.controller.js";
import { HandwritingNestController } from "./handwriting-nest.controller.js";
import { TypingNestController } from "./typing-nest.controller.js";
import { HandwritingRepository } from "../repositories/HandwritingRepository.js";
import { HandwritingRatingService } from "../services/HandwritingRatingService.js";
import { TypingVerifyService } from "../services/TypingVerifyService.js";
import { ReviewRepository } from "../repositories/ReviewRepository.js";
import { UserSrsParamsRepository } from "../repositories/UserSrsParamsRepository.js";
import { ReviewService } from "../services/ReviewService.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { ActivityModule } from "../../activity/nest/activity.module.js";
import { ReleaseFlagsModule } from "../../release-flags/index.js";
import { ActivityService } from "../../activity/index.js";

@Module({
  imports: [GuardsModule, ActivityModule, ReleaseFlagsModule],
  controllers: [ReviewNestController, HandwritingNestController, TypingNestController],
  providers: [
    { provide: ReviewRepository, useFactory: () => new ReviewRepository() },
    { provide: UserSrsParamsRepository, useFactory: () => new UserSrsParamsRepository() },
    { provide: HandwritingRepository, useFactory: () => new HandwritingRepository() },
    {
      provide: ReviewService,
      useFactory: (
        repository: ReviewRepository,
        activityService: ActivityService,
        handwritingRepository: HandwritingRepository,
        paramsRepository: UserSrsParamsRepository,
      ) => new ReviewService(repository, activityService, handwritingRepository, paramsRepository),
      inject: [ReviewRepository, ActivityService, HandwritingRepository, UserSrsParamsRepository],
    },
    {
      provide: HandwritingRatingService,
      useFactory: (reviewService: ReviewService, repository: HandwritingRepository) =>
        new HandwritingRatingService(reviewService, repository),
      inject: [ReviewService, HandwritingRepository],
    },
    {
      provide: TypingVerifyService,
      useFactory: (
        reviewService: ReviewService,
        repository: HandwritingRepository,
        activityService: ActivityService,
      ) => new TypingVerifyService(reviewService, repository, activityService),
      inject: [ReviewService, HandwritingRepository, ActivityService],
    },
  ],
  exports: [ReviewService],
})
export class ReviewModule {}
