/**
 * @file apps/backend/src/modules/preferences/nest/preferences.module.ts
 * @description NestJS module for the learner display preferences (Epic 49 / Story 49-2) and the learner focus (Epic 51 /
 *   Story 51-1). Providers use `useFactory` + `inject`, as in `CarryoverWeightModule`, because the dev loop emits no
 *   decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { FocusPreferenceRepository } from "../repositories/FocusPreferenceRepository.js";
import { FocusPreferenceService } from "../services/FocusPreferenceService.js";
import { ScriptPreferenceRepository } from "../repositories/ScriptPreferenceRepository.js";
import { ScriptPreferenceService } from "../services/ScriptPreferenceService.js";
import { FocusPreferenceNestController } from "./focus-preference-nest.controller.js";
import { ScriptPreferenceNestController } from "./script-preference-nest.controller.js";

@Module({
  imports: [GuardsModule],
  controllers: [ScriptPreferenceNestController, FocusPreferenceNestController],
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
  ],
})
export class PreferencesModule {}
