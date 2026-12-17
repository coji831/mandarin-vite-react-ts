/**
 * @file apps/backend/src/modules/speech-scoring/nest/speech-scoring.module.ts
 * @description NestJS `@Module` for the speech-scoring seam (Epic 31 /
 * Story 31-2).
 *
 * Wires the `TONE_SCORER` seam to the M1 `NotConfiguredToneScorer` (errors, never
 * a pass; M2 / Story 31-1 swaps the vendor scorer behind the same token) and
 * builds `SpeechScoringService` + `SpeakingAttemptsService` via `useFactory` +
 * `@Inject()` (tsx/esbuild emits no decorator metadata in the dev loop).
 * Imports `SharedModule` (shared infra) and `GuardsModule` (the route's
 * `OptionalAuthGuard`). No persistence provider of its own — audio is never
 * stored (F-02).
 */
import { Module } from "@nestjs/common";
import { SpeakingAttemptsNestController } from "./speaking-attempts-nest.controller.js";
import { TONE_SCORER } from "../constants.js";
import { NotConfiguredToneScorer } from "../services/NotConfiguredToneScorer.js";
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
      provide: SpeakingAttemptsService,
      useFactory: (scoring: SpeechScoringService) => new SpeakingAttemptsService(scoring),
      inject: [SpeechScoringService],
    },
  ],
  exports: [SpeechScoringService, SpeakingAttemptsService, TONE_SCORER],
})
export class SpeechScoringModule {}
