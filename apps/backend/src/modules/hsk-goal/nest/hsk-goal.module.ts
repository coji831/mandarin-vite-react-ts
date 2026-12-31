/**
 * @file apps/backend/src/modules/hsk-goal/nest/hsk-goal.module.ts
 * @description NestJS module for the signed-in learner's HSK goal (Epic 55 / Story 55-2). Providers use `useFactory` +
 *   `inject`, as in `PreferencesModule`, because the dev loop emits no decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { HskGoalRepository } from "../repositories/HskGoalRepository.js";
import { HskGoalService } from "../services/HskGoalService.js";
import { HskGoalNestController } from "./hsk-goal-nest.controller.js";

@Module({
  imports: [GuardsModule],
  controllers: [HskGoalNestController],
  providers: [
    { provide: HskGoalRepository, useFactory: () => new HskGoalRepository() },
    {
      provide: HskGoalService,
      useFactory: (store: HskGoalRepository) => new HskGoalService(store),
      inject: [HskGoalRepository],
    },
  ],
})
export class HskGoalModule {}
