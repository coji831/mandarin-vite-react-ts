/**
 * @file apps/backend/src/modules/tone-gate/services/ToneGateOrchestrator.ts
 * @description Gate scoring orchestrator (Epic 31 / Story 31-4, moved 29-3).
 *
 * Aggregates the 20 per-drill POSTs over a gate attempt through the 31-2
 * scoring seam and compares the per-pair verdicts against
 * `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS` (16). On a pass it is the
 * sole server-side writer of `PhaseGate.toneGatePassed` / `toneGatePassedAt`
 * (registered learners). Below the threshold it returns `retry` with guidance
 * naming every failing tone pair. No fallback scoring path exists: scorer
 * errors propagate (503 / 504), never a verdict and never a pass.
 */
import type { ToneGateDrill } from "@prisma/client";
import type {
  ToneGateAttemptResponse,
  ToneGateFailingPair,
  ToneScoreVerdict,
} from "@mandarin/shared-types";
import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";
import type { ScoringAttemptRepository } from "../../speech-scoring/repositories/ScoringAttemptRepository.js";
import type { ScoringIdempotencyService } from "../../speech-scoring/services/ScoringIdempotencyService.js";
import type { SpeechScoringService } from "../../speech-scoring/services/SpeechScoringService.js";
import { toToneGateAttemptResponse } from "../../speech-scoring/services/attempt-response.js";
import type { GateAttemptInput } from "../types/index.js";
import type { ToneGateRepository } from "../repositories/ToneGateRepository.js";
import { ToneGateAttemptValidationError } from "./tone-gate-attempt-errors.js";

function isFullyPassing(verdict: ToneScoreVerdict | undefined): boolean {
  return (
    verdict !== undefined &&
    verdict.syllables.length > 0 &&
    verdict.syllables.every((syllable) => syllable.verdict === "pass")
  );
}

export class ToneGateOrchestrator {
  constructor(
    private readonly toneGateRepository: ToneGateRepository,
    private readonly speechScoringService: SpeechScoringService,
    private readonly idempotency: ScoringIdempotencyService,
    private readonly attemptRepository: ScoringAttemptRepository,
  ) {}

  async submitGateAttempt(input: GateAttemptInput): Promise<ToneGateAttemptResponse> {
    try {
      const stored = await this.idempotency.execute(
        input.idempotencyKey,
        input.ownerKey,
        async () => {
          const drills = await this.toneGateRepository.findAllDrills();
          const drill = drills.find((candidate) => candidate.id === input.drillId);
          if (
            drill === undefined ||
            input.totalDrills !== drills.length ||
            input.drillIndex < 0 ||
            input.drillIndex >= input.totalDrills
          ) {
            throw new ToneGateAttemptValidationError();
          }

          const current = await this.resolveCurrentAttemptNumber(input.ownerKey, input.totalDrills);

          const verdict = await this.speechScoringService.scoreTake({
            mode: "gate",
            drillId: drill.id,
            pinyin: `${drill.firstPinyin} ${drill.secondPinyin}`,
            tonePattern: drill.tonePattern,
            f0: input.f0,
            audio: input.audio,
          });

          const base = {
            idempotencyKey: input.idempotencyKey,
            ownerKey: input.ownerKey,
            isGuest: input.isGuest,
            mode: "gate" as const,
            drillId: drill.id,
            drillIndex: input.drillIndex,
            totalDrills: input.totalDrills,
            attemptNumber: current,
            verdict,
            nextStep: null,
            quotaState: null,
          };

          if (input.drillIndex < input.totalDrills - 1) {
            return { ...base, status: "in_progress" as const, failingPairs: [] };
          }

          const previousRows = await this.attemptRepository.findGateAttemptRows(
            input.ownerKey,
            current,
          );
          const verdictsByDrillId = new Map<string, ToneScoreVerdict>();
          for (const row of previousRows) verdictsByDrillId.set(row.drillId, row.verdict);
          verdictsByDrillId.set(drill.id, verdict);

          let correctPairs = 0;
          const failingPairs: ToneGateFailingPair[] = [];
          for (const candidate of drills) {
            if (isFullyPassing(verdictsByDrillId.get(candidate.id))) {
              correctPairs += 1;
            } else {
              failingPairs.push(toFailingPair(candidate));
            }
          }

          if (correctPairs >= GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS) {
            if (!input.isGuest && input.userId !== null) {
              await this.toneGateRepository.markToneGatePassed(input.userId, new Date());
            }
            return { ...base, status: "passed" as const, failingPairs: [] };
          }
          return { ...base, status: "retry" as const, failingPairs };
        },
      );
      return toToneGateAttemptResponse(stored);
    } finally {
      // A replay never reaches the scorer; wipe the ephemeral audio here too
      // (no-op when the scorer already wiped it) — F-02.
      input.audio.buffer.fill(0);
    }
  }

  private async resolveCurrentAttemptNumber(
    ownerKey: string,
    totalDrills: number,
  ): Promise<number> {
    const latest = await this.attemptRepository.findLatestGateAttemptNumber(ownerKey);
    if (latest === null) return 1;
    const rows = await this.attemptRepository.findGateAttemptRows(ownerKey, latest);
    const isComplete = rows.some((row) => row.drillIndex === totalDrills - 1);
    return isComplete ? latest + 1 : latest;
  }
}

function toFailingPair(drill: ToneGateDrill): ToneGateFailingPair {
  return { id: drill.id, pairText: drill.chinese, tonePattern: drill.tonePattern };
}
