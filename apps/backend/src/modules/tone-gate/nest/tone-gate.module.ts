/**
 * @file apps/backend/src/modules/tone-gate/nest/tone-gate.module.ts
 * @description NestJS `@Module` for the tone-gate module (Epic 29 / Story 29.1).
 *
 * Wires `ToneGateRepository` (drill Prisma data access) + the shared
 * `ToneGatePassRepository` + `ToneGateTokenService` into `ToneGateService` via
 * `useFactory` + `@Inject()` (tsx/esbuild emits no decorator metadata in the
 * dev loop). Imports `SharedModule` for the tone-gate pass read / token
 * service, `GuardsModule` for the status route's `OptionalAuthGuard`, and
 * `SpeechScoringModule` for the 31-4 gate orchestrator's scoring seam +
 * idempotency store. No cross-module circular dependency (GuardsModule and
 * SpeechScoringModule depend only on SharedModule).
 */

import { Module } from "@nestjs/common";
import { ToneGateNestController } from "./tone-gate-nest.controller.js";
import { ToneGateAttemptsNestController } from "./tone-gate-attempts-nest.controller.js";
import { ToneGateRepository } from "../repositories/ToneGateRepository.js";
import { ToneGateService } from "../services/ToneGateService.js";
import { ToneGateOrchestrator } from "../services/ToneGateOrchestrator.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { ToneGatePassRepository } from "../../../shared/infrastructure/repositories/ToneGatePassRepository.js";
import { ToneGateTokenService } from "../../../shared/infrastructure/security/ToneGateTokenService.js";
import { SpeechScoringModule } from "../../speech-scoring/nest/speech-scoring.module.js";
import { ScoringAttemptRepository } from "../../speech-scoring/repositories/ScoringAttemptRepository.js";
import { GuestAttemptBudgetService } from "../../speech-scoring/services/GuestAttemptBudgetService.js";
import { ScoringIdempotencyService } from "../../speech-scoring/services/ScoringIdempotencyService.js";
import { SpeechScoringService } from "../../speech-scoring/services/SpeechScoringService.js";

@Module({
  imports: [SharedModule, GuardsModule, SpeechScoringModule],
  controllers: [ToneGateNestController, ToneGateAttemptsNestController],
  providers: [
    { provide: ToneGateRepository, useFactory: () => new ToneGateRepository() },
    {
      provide: ToneGateService,
      useFactory: (
        toneGateRepository: ToneGateRepository,
        toneGatePassRepository: ToneGatePassRepository,
        toneGateTokenService: ToneGateTokenService,
      ) => new ToneGateService(toneGateRepository, toneGatePassRepository, toneGateTokenService),
      inject: [ToneGateRepository, ToneGatePassRepository, ToneGateTokenService],
    },
    {
      provide: ToneGateOrchestrator,
      useFactory: (
        toneGateRepository: ToneGateRepository,
        speechScoringService: SpeechScoringService,
        idempotency: ScoringIdempotencyService,
        attemptRepository: ScoringAttemptRepository,
        guestAttemptBudget: GuestAttemptBudgetService,
      ) =>
        new ToneGateOrchestrator(
          toneGateRepository,
          speechScoringService,
          idempotency,
          attemptRepository,
          guestAttemptBudget,
        ),
      inject: [
        ToneGateRepository,
        SpeechScoringService,
        ScoringIdempotencyService,
        ScoringAttemptRepository,
        GuestAttemptBudgetService,
      ],
    },
  ],
  exports: [ToneGateService, ToneGateOrchestrator],
})
export class ToneGateModule {}
