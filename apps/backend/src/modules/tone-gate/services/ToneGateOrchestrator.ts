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
 *
 * Guest gate sub-cap (Story 31-5): at most 3 scored attempts per UTC day per
 * guest; the 4th attempt makes 0 scoring calls and returns self-check
 * guidance only — never a pass, token or queue.
 */
import type { ToneGateDrill } from "@prisma/client";
import type {
  ToneGateAttemptResponse,
  ToneGateFailingPair,
  ToneScoreVerdict,
} from "@mandarin/shared-types";
import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";
import { createLogger } from "../../../shared/utils/logger.js";
import type { ActivityService } from "../../activity/index.js";
import type { ScoringAttemptRepository } from "../../speech-scoring/repositories/ScoringAttemptRepository.js";
import type { GuestAttemptBudgetService } from "../../speech-scoring/services/GuestAttemptBudgetService.js";
import {
  GATE_SELF_CHECK_NEXT_STEP,
  quotaStateText,
} from "../../speech-scoring/services/GuestAttemptBudgetService.js";
import type { ScoringIdempotencyService } from "../../speech-scoring/services/ScoringIdempotencyService.js";
import type { SpeechScoringService } from "../../speech-scoring/services/SpeechScoringService.js";
import { ToneGateAttemptValidationError } from "../../speech-scoring/services/scorer-errors.js";
import { toToneGateAttemptResponse } from "../../speech-scoring/services/attempt-response.js";
import type { GateAttemptInput } from "../types/index.js";
import type { ToneGateRepository } from "../repositories/ToneGateRepository.js";

const logger = createLogger("ToneGateOrchestrator");

const drillLocks = new Map<string, Promise<void>>();

/**
 * In-process per-key tail-chain mutex. Serialises gate submissions for the
 * same owner+drill inside one backend process so the per-drill "one score per
 * attempt" check-then-act cannot race. Across backend instances a concurrent
 * repeat with distinct keys is a documented M1 multi-instance limitation.
 */
async function withDrillLock<T>(key: string, run: () => Promise<T>): Promise<T> {
  const previous = drillLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => next);
  drillLocks.set(key, tail);
  await previous;
  try {
    return await run();
  } finally {
    release();
    if (drillLocks.get(key) === tail) drillLocks.delete(key);
  }
}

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
    private readonly guestAttemptBudget: GuestAttemptBudgetService,
    private readonly activityService: ActivityService,
  ) {}

  async submitGateAttempt(input: GateAttemptInput): Promise<ToneGateAttemptResponse> {
    try {
      const lockKey = `${input.ownerKey}:gate:${input.drillId}`;
      const stored = await withDrillLock(lockKey, async () => {
        const drills = await this.toneGateRepository.findAllDrills();
        const drill = drills[input.drillIndex];
        if (
          drill === undefined ||
          drill.id !== input.drillId ||
          input.totalDrills !== drills.length
        ) {
          throw new ToneGateAttemptValidationError();
        }

        const { attemptNumber: current, isNewAttempt } = await this.resolveAttempt(
          input.ownerKey,
          input.totalDrills,
        );

        // One score per drill per attempt (Story 31-5): a repeat submission
        // with a fresh Idempotency-Key returns the stored row and makes NO
        // second scoring call or extra row write. Serialised per owner+drill
        // by `withDrillLock` in this process; a cross-instance concurrent
        // repeat with distinct keys is a documented M1 limitation.
        if (!isNewAttempt) {
          const scoredEarlier = await this.attemptRepository.findGateAttemptRowForDrill(
            input.ownerKey,
            current,
            drill.id,
          );
          if (scoredEarlier !== null) return scoredEarlier;
        }

        return this.idempotency.execute(input.idempotencyKey, input.ownerKey, async () => {
          const budget = input.isGuest
            ? await this.guestAttemptBudget.gateBudget(input.ownerKey)
            : null;

          // Guest gate sub-cap: the 4th attempt inside the same UTC day makes
          // 0 scoring calls and returns self-check guidance only — never a
          // pass, token or queue (Story 31-5).
          if (input.isGuest && isNewAttempt && budget !== null && budget.blocked) {
            return {
              idempotencyKey: input.idempotencyKey,
              ownerKey: input.ownerKey,
              isGuest: true,
              mode: "gate" as const,
              drillId: drill.id,
              drillIndex: input.drillIndex,
              totalDrills: input.totalDrills,
              attemptNumber: current,
              status: "self_check" as const,
              verdict: null,
              failingPairs: [],
              nextStep: GATE_SELF_CHECK_NEXT_STEP,
              quotaState: budget.quotaState,
            };
          }

          const verdict = await this.speechScoringService.scoreTake({
            mode: "gate",
            drillId: drill.id,
            pinyin: `${drill.firstPinyin} ${drill.secondPinyin}`,
            tonePattern: drill.tonePattern,
            f0: input.f0,
            audio: input.audio,
          });

          const quotaState =
            budget === null
              ? null
              : quotaStateText(
                  "gate",
                  budget.attemptsUsedToday + (isNewAttempt ? 1 : 0),
                  budget.max,
                );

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
            quotaState,
          };

          if (input.drillIndex < input.totalDrills - 1) {
            return { ...base, status: "in_progress" as const, failingPairs: [] };
          }

          const previousRows = await this.attemptRepository.findGateAttemptRows(
            input.ownerKey,
            current,
          );
          const verdictsByDrillId = new Map<string, ToneScoreVerdict>();
          for (const row of previousRows) {
            if (row.verdict !== null) verdictsByDrillId.set(row.drillId, row.verdict);
          }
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
              // Epic 32 / Story 32-5: gate_passed — registered passes only,
              // after the pass write succeeds. Fire-and-forget.
              try {
                this.activityService.record(input.userId, {
                  type: "gate_passed",
                  payload: {
                    attemptNumber: current,
                    correctPairs,
                    totalPairs: drills.length,
                  },
                });
              } catch (err) {
                logger.warn("Failed to record gate_passed activity event", err);
              }
            }
            return { ...base, status: "passed" as const, failingPairs: [] };
          }
          return { ...base, status: "retry" as const, failingPairs };
        });
      });
      return toToneGateAttemptResponse(stored);
    } finally {
      // A replay never reaches the scorer; wipe the ephemeral audio here too
      // (no-op when the scorer already wiped it) — F-02.
      input.audio.buffer.fill(0);
    }
  }

  private async resolveAttempt(
    ownerKey: string,
    totalDrills: number,
  ): Promise<{ attemptNumber: number; isNewAttempt: boolean }> {
    const latest = await this.attemptRepository.findLatestGateAttemptNumber(ownerKey);
    if (latest === null) return { attemptNumber: 1, isNewAttempt: true };
    const rows = await this.attemptRepository.findGateAttemptRows(ownerKey, latest);
    const isComplete = rows.some((row) => row.drillIndex === totalDrills - 1);
    return isComplete
      ? { attemptNumber: latest + 1, isNewAttempt: true }
      : { attemptNumber: latest, isNewAttempt: false };
  }
}

function toFailingPair(drill: ToneGateDrill): ToneGateFailingPair {
  return { id: drill.id, pairText: drill.chinese, tonePattern: drill.tonePattern };
}
