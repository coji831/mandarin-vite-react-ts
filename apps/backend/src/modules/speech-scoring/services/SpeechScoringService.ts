/**
 * @file apps/backend/src/modules/speech-scoring/services/SpeechScoringService.ts
 * @description Scores one take through the `ToneScorer` seam under the
 * injectable latency budget (Epic 31 / Story 31-2).
 *
 * Contract:
 *   - The scorer call runs under `latencyBudgetMs` (default
 *     `SCORING_LATENCY_BUDGET_MS` = 1500 ms). Exceeding it throws
 *     `ScoringLatencyExceededError` (→ 504 `SPEECH_API_LATENCY_EXCEEDED`).
 *   - Any scorer failure throws `ScorerUnavailableError` (→ 503
 *     `SCORER_UNAVAILABLE`). There is no fallback verdict, never a pass.
 *   - The ephemeral audio buffer is wiped in `finally` — immediately after the
 *     score (F-02); nothing async outlives the call with the raw audio.
 */
import { Inject } from "@nestjs/common";
import type { ToneScoreVerdict } from "@mandarin/shared-types";
import { SCORING_LATENCY_BUDGET_MS, TONE_SCORER } from "../constants.js";
import type { ToneScorer, ToneScoringInput } from "../types/index.js";
import { ScorerUnavailableError, ScoringLatencyExceededError } from "./scorer-errors.js";

export class SpeechScoringService {
  constructor(
    @Inject(TONE_SCORER) private readonly scorer: ToneScorer,
    private readonly latencyBudgetMs: number = SCORING_LATENCY_BUDGET_MS,
  ) {}

  async scoreTake(input: ToneScoringInput): Promise<ToneScoreVerdict> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await new Promise<ToneScoreVerdict>((resolve, reject) => {
        timer = setTimeout(() => {
          reject(new ScoringLatencyExceededError(this.latencyBudgetMs));
        }, this.latencyBudgetMs);

        Promise.resolve()
          .then(() => this.scorer.score(input))
          .then(resolve, (error: unknown) => {
            if (
              error instanceof ScoringLatencyExceededError ||
              error instanceof ScorerUnavailableError
            ) {
              reject(error);
              return;
            }
            reject(new ScorerUnavailableError());
          });
      });
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      input.audio.buffer.fill(0);
    }
  }
}
