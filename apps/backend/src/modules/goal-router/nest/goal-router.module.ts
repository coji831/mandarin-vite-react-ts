/**
 * @file apps/backend/src/modules/goal-router/nest/goal-router.module.ts
 * @description NestJS `@Module` for the goal-router module (Epic 30 / Story 30-3;
 * loop-preview wiring from Story 35-13).
 *
 * Wires `GoalRouterService` with `LearnerTrackService` (imported from the
 * progression module barrel) + `ActivityService` via `useFactory` + `@Inject()`
 * (tsx/esbuild emits no decorator metadata in the dev loop). `GuardsModule`
 * supplies the `RequireAuthGuard` used by the decision route; `ActivityModule`
 * is imported so `ActivityService` is injected for `track_selected`
 * activity-event emission (Story 32-5). No repository of its own —
 * `LearnerTrackService` remains the sole track writer.
 *
 * Story 35-13: registers `StandardHskLoopPreviewProvider`, binds the
 * `LOOP_PREVIEW_PROVIDER_MAP` seam to `{ standardHsk, fastCasual }`
 * (Story 38-5 registers `FastCasualLoopPreviewProvider`) and wires
 * `LoopPreviewService` for the public read-only preview route.
 */
import { Module } from "@nestjs/common";
import type { LoopPreviewProviderMap } from "@mandarin/shared-types";
import { GoalRouterNestController } from "./goal-router-nest.controller.js";
import { GoalRouterService } from "../services/GoalRouterService.js";
import { LoopPreviewService } from "../services/LoopPreviewService.js";
import {
  FastCasualLoopPreviewProvider,
  StandardHskLoopPreviewProvider,
  createLoopPreviewProviderMap,
} from "../providers/index.js";
import { LOOP_PREVIEW_PROVIDER_MAP } from "../types/index.js";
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
    {
      provide: StandardHskLoopPreviewProvider,
      useFactory: () => new StandardHskLoopPreviewProvider(),
    },
    {
      provide: FastCasualLoopPreviewProvider,
      useFactory: () => new FastCasualLoopPreviewProvider(),
    },
    {
      provide: LOOP_PREVIEW_PROVIDER_MAP,
      useFactory: (
        standardHsk: StandardHskLoopPreviewProvider,
        fastCasual: FastCasualLoopPreviewProvider,
      ): LoopPreviewProviderMap => createLoopPreviewProviderMap(standardHsk, fastCasual),
      inject: [StandardHskLoopPreviewProvider, FastCasualLoopPreviewProvider],
    },
    {
      provide: LoopPreviewService,
      useFactory: (providers: LoopPreviewProviderMap) => new LoopPreviewService(providers),
      inject: [LOOP_PREVIEW_PROVIDER_MAP],
    },
  ],
  exports: [GoalRouterService, LoopPreviewService],
})
export class GoalRouterModule {}
