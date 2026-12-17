/**
 * @file apps/backend/src/modules/speech-scoring/services/SpeakingAttemptsService.ts
 * @description Scores one speaking take (A1 shadowing / A2 read-aloud) through
 * the scoring seam (Epic 31 / Story 31-2) with `Idempotency-Key` replay
 * (Story 31-3).
 *
 * Speaking prompts are identified by `drillId`; the prompt metadata (spoken
 * pinyin, tone pattern) is resolved from the foundations pinyin-tones pool, so
 * the seam input carries the real prompt metadata, never the bare id. An
 * unknown prompt id is rejected with `ToneGateAttemptValidationError` before
 * any scoring call.
 *
 * Scoring runs at most once per idempotency key: a replay returns the stored
 * result-only `ToneGateAttempt` row with no second scorer call and no second
 * stored attempt (charge-once, F-08). Audio is never stored (F-02).
 *
 * Story 31-5 adds the guest attempt budget on top of the stored rows.
 */
import type { ToneGateAttemptResponse } from "@mandarin/shared-types";
import type { FoundationsService } from "../../foundations/services/FoundationsService.js";
import type { ScoringMode, SubmitSpeakingAttemptInput } from "../types/index.js";
import { toToneGateAttemptResponse } from "./attempt-response.js";
import type { GuestAttemptBudgetService } from "./GuestAttemptBudgetService.js";
import { quotaStateText, SPEAKING_SELF_CHECK_NEXT_STEP } from "./GuestAttemptBudgetService.js";
import type { ScoringIdempotencyService } from "./ScoringIdempotencyService.js";
import type { SpeechScoringService } from "./SpeechScoringService.js";
import { ToneGateAttemptValidationError } from "./scorer-errors.js";

interface TonePairMetadata {
  id?: unknown;
  chinese?: unknown;
  dictionaryPinyin?: unknown;
  spokenPinyin?: unknown;
  rule?: unknown;
  pattern?: unknown;
}

export class SpeakingAttemptsService {
  constructor(
    private readonly speechScoringService: SpeechScoringService,
    private readonly idempotency: ScoringIdempotencyService,
    private readonly guestAttemptBudget: GuestAttemptBudgetService,
    private readonly foundationsService: FoundationsService,
  ) {}

  async submitSpeakingAttempt(input: SubmitSpeakingAttemptInput): Promise<ToneGateAttemptResponse> {
    const mode: ScoringMode = input.format === "read-aloud" ? "read-aloud" : "shadowing";
    try {
      const stored = await this.idempotency.execute(
        input.idempotencyKey,
        input.ownerKey,
        async () => {
          const { pinyin, tonePattern } = await this.resolvePromptMetadata(input.drillId);

          const budget = input.isGuest
            ? await this.guestAttemptBudget.speakingBudget(input.ownerKey, input.format)
            : null;

          // Guest speaking cap: over the 3+3 daily quota → self-check guidance
          // only, with 0 scoring calls (Story 31-5).
          if (budget !== null && budget.blocked) {
            return {
              idempotencyKey: input.idempotencyKey,
              ownerKey: input.ownerKey,
              isGuest: input.isGuest,
              mode,
              drillId: input.drillId,
              drillIndex: input.drillIndex,
              totalDrills: input.totalDrills,
              attemptNumber: 1,
              status: "self_check" as const,
              verdict: null,
              failingPairs: [],
              nextStep: SPEAKING_SELF_CHECK_NEXT_STEP,
              quotaState: budget.quotaState,
            };
          }

          const verdict = await this.speechScoringService.scoreTake({
            mode,
            drillId: input.drillId,
            pinyin,
            tonePattern,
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
            status: "in_progress" as const,
            verdict,
            failingPairs: [],
            nextStep: null,
            quotaState:
              budget === null
                ? null
                : quotaStateText(input.format, budget.attemptsUsedToday + 1, budget.max),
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

  private async resolvePromptMetadata(
    promptId: string,
  ): Promise<{ pinyin: string; tonePattern: string }> {
    const pool = await this.foundationsService.getPinyinTonesPool();
    const tonePairs: TonePairMetadata[] = Array.isArray(pool.tonePairs)
      ? (pool.tonePairs as TonePairMetadata[])
      : [];
    const pair = tonePairs.find(
      (candidate) =>
        typeof candidate === "object" && candidate !== null && candidate.id === promptId,
    );
    if (pair === undefined) throw new ToneGateAttemptValidationError();

    const spoken = typeof pair.spokenPinyin === "string" ? pair.spokenPinyin : "";
    const dictionary = typeof pair.dictionaryPinyin === "string" ? pair.dictionaryPinyin : "";
    const pinyin = spoken || dictionary;
    if (pinyin.length === 0) throw new ToneGateAttemptValidationError();
    const tonePattern = typeof pair.pattern === "string" ? pair.pattern : "";
    return { pinyin, tonePattern };
  }
}
