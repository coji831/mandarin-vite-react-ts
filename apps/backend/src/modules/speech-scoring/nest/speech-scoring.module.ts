/**
 * @file apps/backend/src/modules/speech-scoring/nest/speech-scoring.module.ts
 * @description NestJS `@Module` for the speech-scoring seam (Epic 31 /
 * Story 31-2) and the scoring POST idempotency store (Story 31-3).
 *
 * Wires the `TONE_SCORER` seam to the M1 `NotConfiguredToneScorer` (errors, never
 * a pass; M2 / Story 31-1 swaps the vendor scorer behind the same token) and
 * builds `SpeechScoringService`, `ScoringIdempotencyService` +
 * `SpeakingAttemptsService` via `useFactory` + `@Inject()` (tsx/esbuild emits
 * no decorator metadata in the dev loop). Imports `SharedModule` (shared infra)
 * and `GuardsModule` (the route's `OptionalAuthGuard`).
 * `ScoringAttemptRepository` persists the result-only `ToneGateAttempt` row
 * keyed by `Idempotency-Key` — never audio or F0 (F-02).
 */
import { Module } from "@nestjs/common";
import { SpeakingAttemptsNestController } from "./speaking-attempts-nest.controller.js";
import { TONE_SCORER } from "../constants.js";
import { ScoringAttemptRepository } from "../repositories/ScoringAttemptRepository.js";
import { NotConfiguredToneScorer } from "../services/NotConfiguredToneScorer.js";
import { ScoringIdempotencyService } from "../services/ScoringIdempotencyService.js";
import { SpeechScoringService } from "../services/SpeechScoringService.js";
import { SpeakingAttemptsService } from "../services/SpeakingAttemptsService.js";
import type { ToneScorer } from "../types/index.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";

@Module({
  imports: [SharedModule, GuardsModule],
  controllers: [SpeakingAttemptsNestController],
  providers: [
    { provide: TONE_SCORER, useFactory: () => new NotConfiguredToneScorer() },
    {
      provide: SpeechScoringService,
      useFactory: (scorer: ToneScorer) => new SpeechScoringService(scorer),
      inject: [TONE_SCORER],
    },
    {
      provide: ScoringAttemptRepository,
      useFactory: () => new ScoringAttemptRepository(),
    },
    {
      provide: ScoringIdempotencyService,
      useFactory: (repository: ScoringAttemptRepository) =>
        new ScoringIdempotencyService(repository),
      inject: [ScoringAttemptRepository],
    },
    {
      provide: SpeakingAttemptsService,
      useFactory: (scoring: SpeechScoringService, idempotency: ScoringIdempotencyService) =>
        new SpeakingAttemptsService(scoring, idempotency),
      inject: [SpeechScoringService, ScoringIdempotencyService],
    },
  ],
  exports: [
    SpeechScoringService,
    SpeakingAttemptsService,
    ScoringIdempotencyService,
    ScoringAttemptRepository,
    TONE_SCORER,
  ],
})
export class SpeechScoringModule {}
