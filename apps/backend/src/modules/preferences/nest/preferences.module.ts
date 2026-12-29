/**
 * @file apps/backend/src/modules/preferences/nest/preferences.module.ts
 * @description NestJS module for the learner display preferences (Epic 49 / Story 49-2) and the learner focus (Epic 51 /
 *   Story 51-1). Providers use `useFactory` + `inject`, as in `CarryoverWeightModule`, because the dev loop emits no
 *   decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { ActivityModule } from "../../activity/nest/activity.module.js";
import { ActivityService } from "../../activity/index.js";
import { GoalRouterModule } from "../../goal-router/nest/goal-router.module.js";
import { GoalRouterService } from "../../goal-router/index.js";
import { ProgressionModule } from "../../progression/nest/progression.module.js";
import { LearnerTrackService } from "../../progression/index.js";
import { FocusPreferenceRepository } from "../repositories/FocusPreferenceRepository.js";
import { FocusPreferenceService } from "../services/FocusPreferenceService.js";
import { FirstRunPreferenceRepository } from "../repositories/FirstRunPreferenceRepository.js";
import { FirstRunPreferenceService } from "../services/FirstRunPreferenceService.js";
import { ScriptPreferenceRepository } from "../repositories/ScriptPreferenceRepository.js";
import { ScriptPreferenceService } from "../services/ScriptPreferenceService.js";
import { FirstRunPreferenceNestController } from "./first-run-preference-nest.controller.js";
import { FocusPreferenceNestController } from "./focus-preference-nest.controller.js";
import { ScriptPreferenceNestController } from "./script-preference-nest.controller.js";

@Module({
  imports: [GuardsModule, ProgressionModule, GoalRouterModule, ActivityModule],
  controllers: [
    ScriptPreferenceNestController,
    FocusPreferenceNestController,
    FirstRunPreferenceNestController,
  ],
  providers: [
    { provide: ScriptPreferenceRepository, useFactory: () => new ScriptPreferenceRepository() },
    {
      provide: ScriptPreferenceService,
      useFactory: (store: ScriptPreferenceRepository) => new ScriptPreferenceService(store),
      inject: [ScriptPreferenceRepository],
    },
    { provide: FocusPreferenceRepository, useFactory: () => new FocusPreferenceRepository() },
    {
      provide: FocusPreferenceService,
      useFactory: (store: FocusPreferenceRepository) => new FocusPreferenceService(store),
      inject: [FocusPreferenceRepository],
    },
    { provide: FirstRunPreferenceRepository, useFactory: () => new FirstRunPreferenceRepository() },
    {
      provide: FirstRunPreferenceService,
      useFactory: (
        store: FirstRunPreferenceRepository,
        learnerTrackService: LearnerTrackService,
        goalRouterService: GoalRouterService,
        activity: ActivityService,
      ) => new FirstRunPreferenceService(store, learnerTrackService, goalRouterService, activity),
      inject: [
        FirstRunPreferenceRepository,
        LearnerTrackService,
        GoalRouterService,
        ActivityService,
      ],
    },
  ],
})
export class PreferencesModule {}
