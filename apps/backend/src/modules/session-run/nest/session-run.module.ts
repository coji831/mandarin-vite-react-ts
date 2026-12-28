/**
 * @file apps/backend/src/modules/session-run/nest/session-run.module.ts
 * @description NestJS module for the saved daily run (Epic 51 / Story 51-9). Providers use `useFactory` + `inject`, as in
 *   `PreferencesModule`, because the dev loop emits no decorator metadata.
 */
import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { SessionRunRepository } from "../repositories/SessionRunRepository.js";
import { SessionRunService } from "../services/SessionRunService.js";
import { SessionRunNestController } from "./session-run-nest.controller.js";

@Module({
  imports: [GuardsModule],
  controllers: [SessionRunNestController],
  providers: [
    { provide: SessionRunRepository, useFactory: () => new SessionRunRepository() },
    {
      provide: SessionRunService,
      useFactory: (store: SessionRunRepository) => new SessionRunService(store),
      inject: [SessionRunRepository],
    },
  ],
})
export class SessionRunModule {}
