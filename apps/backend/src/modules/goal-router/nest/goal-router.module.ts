/**
 * @file apps/backend/src/modules/goal-router/nest/goal-router.module.ts
 * @description NestJS `@Module` for the goal-router module (Epic 30 / Story 30-3).
 *
 * Wires `GoalRouterService` with `LearnerTrackService` (imported from the
 * progression module barrel) via `useFactory` + `@Inject()` (tsx/esbuild emits
 * no decorator metadata in the dev loop). `GuardsModule` supplies the
 * `RequireAuthGuard` used by the decision route. No repository of its own —
 * `LearnerTrackService` remains the sole track writer.
 */
import { Module } from "@nestjs/common";
import { GoalRouterNestController } from "./goal-router-nest.controller.js";
import { GoalRouterService } from "../services/GoalRouterService.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { LearnerTrackService } from "../../progression/index.js";
import { ProgressionModule } from "../../progression/nest/progression.module.js";

@Module({
  imports: [GuardsModule, ProgressionModule],
  controllers: [GoalRouterNestController],
  providers: [
    {
      provide: GoalRouterService,
      useFactory: (learnerTrackService: LearnerTrackService) =>
        new GoalRouterService(learnerTrackService),
      inject: [LearnerTrackService],
    },
  ],
  exports: [GoalRouterService],
})
export class GoalRouterModule {}
