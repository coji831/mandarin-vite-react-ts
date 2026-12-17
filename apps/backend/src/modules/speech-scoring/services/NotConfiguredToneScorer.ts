/**
 * @file apps/backend/src/modules/speech-scoring/services/NotConfiguredToneScorer.ts
 * @description M1 production binding for the `ToneScorer` seam (Epic 31 /
 * Story 31-2). No speech scorer is configured in M1 — the vendor wiring lands
 * in M2 (Story 31-1). This provider always errors with `ScorerUnavailableError`
 * (→ 503 `SCORER_UNAVAILABLE`) and never returns a verdict, never a pass.
 */
import type { ToneScoreVerdict } from "@mandarin/shared-types";
import type { ToneScorer, ToneScoringInput } from "../types/index.js";
import { ScorerUnavailableError } from "./scorer-errors.js";

export class NotConfiguredToneScorer implements ToneScorer {
  async score(_input: ToneScoringInput): Promise<ToneScoreVerdict> {
    throw new ScorerUnavailableError(
      "No speech scorer is configured in M1; vendor wiring lands in M2 (Story 31-1)",
    );
  }
}
