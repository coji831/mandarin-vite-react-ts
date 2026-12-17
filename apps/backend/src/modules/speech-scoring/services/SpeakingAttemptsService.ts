/**
 * @file apps/backend/src/modules/speech-scoring/services/SpeakingAttemptsService.ts
 * @description Scores one speaking take (A1 shadowing / A2 read-aloud) through
 * the scoring seam (Epic 31 / Story 31-2).
 *
 * Speaking prompts are identified by `drillId`; the prompt metadata (pinyin,
 * tone pattern) is resolved by the scorer seam from that prompt id, so the
 * seam input carries the id as `pinyin` and an empty `tonePattern`.
 *
 * Story 31-3 adds the idempotency store (`Idempotency-Key` replay); Story 31-5
 * adds the guest attempt budget. Neither is enforced here yet.
 */
import type { ToneGateAttemptResponse } from "@mandarin/shared-types";
import type { ScoringMode, SubmitSpeakingAttemptInput } from "../types/index.js";
import type { SpeechScoringService } from "./SpeechScoringService.js";

export class SpeakingAttemptsService {
  constructor(private readonly speechScoringService: SpeechScoringService) {}

  async submitSpeakingAttempt(input: SubmitSpeakingAttemptInput): Promise<ToneGateAttemptResponse> {
    const mode: ScoringMode = input.format === "read-aloud" ? "read-aloud" : "shadowing";
    const verdict = await this.speechScoringService.scoreTake({
      mode,
      drillId: input.drillId,
      pinyin: input.drillId,
      tonePattern: "",
      f0: input.f0,
      audio: input.audio,
    });
    return { status: "in_progress", verdict };
  }
}
