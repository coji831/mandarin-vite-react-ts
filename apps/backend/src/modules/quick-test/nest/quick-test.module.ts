/**
 * @file apps/backend/src/modules/quick-test/nest/quick-test.module.ts
 * @description NestJS module for the quick test (Epic 55 / Story 55-6). Providers use `useFactory` + `inject`, as in
 *   `HskGoalModule`, because the dev loop emits no decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { QuickTestRepository } from "../repositories/QuickTestRepository.js";
import { QuickTestService } from "../services/QuickTestService.js";
import { QuickTestNestController } from "./quick-test-nest.controller.js";

@Module({
  imports: [GuardsModule],
  controllers: [QuickTestNestController],
  providers: [
    { provide: QuickTestRepository, useFactory: () => new QuickTestRepository() },
    {
      provide: QuickTestService,
      useFactory: (store: QuickTestRepository) => new QuickTestService(store),
      inject: [QuickTestRepository],
    },
  ],
})
export class QuickTestModule {}
