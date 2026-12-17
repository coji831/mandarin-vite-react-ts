/**
 * @file apps/backend/src/modules/goal-router/nest/goal-router.module.ts
 * @description NestJS `@Module` for the goal-router module (Epic 30 / Story 30-3).
 *
 * Wires `GoalRouterService` with `LearnerTrackService` (imported from the
 * progression module barrel) + `ActivityService` via `useFactory` + `@Inject()`
 * (tsx/esbuild emits no decorator metadata in the dev loop). `GuardsModule`
 * supplies the `RequireAuthGuard` used by the decision route; `ActivityModule`
 * is imported so `ActivityService` is injected for `track_selected`
 * activity-event emission (Story 32-5). No repository of its own —
 * `LearnerTrackService` remains the sole track writer.
 */
import { Module } from "@nestjs/common";
import { GoalRouterNestController } from "./goal-router-nest.controller.js";
import { GoalRouterService } from "../services/GoalRouterService.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { LearnerTrackService } from "../../progression/index.js";
import { ProgressionModule } from "../../progression/nest/progression.module.js";
import { ActivityModule } from "../../activity/nest/activity.module.js";
import { ActivityService } from "../../activity/index.js";

@Module({
  imports: [GuardsModule, ProgressionModule, ActivityModule],
  controllers: [GoalRouterNestController],
  providers: [
    {
      provide: GoalRouterService,
      useFactory: (learnerTrackService: LearnerTrackService, activityService: ActivityService) =>
        new GoalRouterService(learnerTrackService, activityService),
      inject: [LearnerTrackService, ActivityService],
    },
  ],
  exports: [GoalRouterService],
})
export class GoalRouterModule {}
