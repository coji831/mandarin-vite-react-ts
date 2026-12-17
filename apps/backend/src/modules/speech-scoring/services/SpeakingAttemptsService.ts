/**
 * @file apps/backend/src/modules/speech-scoring/services/SpeakingAttemptsService.ts
 * @description Scores one speaking take (A1 shadowing / A2 read-aloud) through
 * the scoring seam (Epic 31 / Story 31-2) with `Idempotency-Key` replay
 * (Story 31-3).
 *
 * Speaking prompts are identified by `drillId`; the prompt metadata (pinyin,
 * tone pattern) is resolved by the scorer seam from that prompt id, so the
 * seam input carries the id as `pinyin` and an empty `tonePattern`.
 *
 * Scoring runs at most once per idempotency key: a replay returns the stored
 * result-only `ToneGateAttempt` row with no second scorer call and no second
 * stored attempt (charge-once, F-08). Audio is never stored (F-02).
 *
 * Story 31-5 adds the guest attempt budget on top of the stored rows.
 */
import type { ToneGateAttemptResponse } from "@mandarin/shared-types";
import type { ScoringMode, SubmitSpeakingAttemptInput } from "../types/index.js";
import { toToneGateAttemptResponse } from "./attempt-response.js";
import type { ScoringIdempotencyService } from "./ScoringIdempotencyService.js";
import type { SpeechScoringService } from "./SpeechScoringService.js";

export class SpeakingAttemptsService {
  constructor(
    private readonly speechScoringService: SpeechScoringService,
    private readonly idempotency: ScoringIdempotencyService,
  ) {}

  async submitSpeakingAttempt(input: SubmitSpeakingAttemptInput): Promise<ToneGateAttemptResponse> {
    const mode: ScoringMode = input.format === "read-aloud" ? "read-aloud" : "shadowing";
    try {
      const stored = await this.idempotency.execute(
        input.idempotencyKey,
        input.ownerKey,
        async () => {
          const verdict = await this.speechScoringService.scoreTake({
            mode,
            drillId: input.drillId,
            pinyin: input.drillId,
            tonePattern: "",
            f0: input.f0,
            audio: input.audio,
          });
          return {
            idempotencyKey: input.idempotencyKey,
            ownerKey: input.ownerKey,
            isGuest: input.isGuest,
            mode,
            drillId: input.drillId,
            drillIndex: input.drillIndex,
            totalDrills: input.totalDrills,
            attemptNumber: 1,
            status: "in_progress",
            verdict,
            failingPairs: [],
            nextStep: null,
            quotaState: null,
          };
        },
      );
      return toToneGateAttemptResponse(stored);
    } finally {
      // Replay path never reaches the scorer, so the ephemeral audio is wiped
      // here too (no-op when the scorer already wiped it) — F-02.
      input.audio.buffer.fill(0);
    }
  }
}
