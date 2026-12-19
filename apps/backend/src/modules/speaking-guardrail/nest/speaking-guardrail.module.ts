/**
 * @file apps/backend/src/modules/speaking-guardrail/nest/speaking-guardrail.module.ts
 * @description NestJS `@Module` for the speaking guardrail (Epic 37 / Story 37-2).
 * Builds the repository and service via `useFactory` (tsx/esbuild emits no
 * decorator metadata in the dev loop); `GuardsModule` supplies `RequireAuthGuard`.
 */
import { Module } from "@nestjs/common";
import { SpeakingGuardrailNestController } from "./speaking-guardrail-nest.controller.js";
import { SpeakingGuardrailRepository } from "../repositories/SpeakingGuardrailRepository.js";
import { SpeakingGuardrailService } from "../services/SpeakingGuardrailService.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";

@Module({
  imports: [GuardsModule],
  controllers: [SpeakingGuardrailNestController],
  providers: [
    { provide: SpeakingGuardrailRepository, useFactory: () => new SpeakingGuardrailRepository() },
    {
      provide: SpeakingGuardrailService,
      useFactory: (repository: SpeakingGuardrailRepository) =>
        new SpeakingGuardrailService(repository),
      inject: [SpeakingGuardrailRepository],
    },
  ],
  exports: [SpeakingGuardrailService],
})
export class SpeakingGuardrailModule {}
