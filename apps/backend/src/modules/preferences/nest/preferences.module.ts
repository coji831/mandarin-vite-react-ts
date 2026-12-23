/**
 * @file apps/backend/src/modules/preferences/nest/preferences.module.ts
 * @description NestJS module for the learner display preferences (Epic 49 / Story 49-2). Providers use `useFactory`
 *   + `inject`, as in `CarryoverWeightModule`, because the dev loop emits no decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { ScriptPreferenceRepository } from "../repositories/ScriptPreferenceRepository.js";
import { ScriptPreferenceService } from "../services/ScriptPreferenceService.js";
import { ScriptPreferenceNestController } from "./script-preference-nest.controller.js";

@Module({
  imports: [GuardsModule],
  controllers: [ScriptPreferenceNestController],
  providers: [
    { provide: ScriptPreferenceRepository, useFactory: () => new ScriptPreferenceRepository() },
    {
      provide: ScriptPreferenceService,
      useFactory: (store: ScriptPreferenceRepository) => new ScriptPreferenceService(store),
      inject: [ScriptPreferenceRepository],
    },
  ],
})
export class PreferencesModule {}
