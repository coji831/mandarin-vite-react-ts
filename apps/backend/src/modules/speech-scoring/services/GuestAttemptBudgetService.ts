/**
 * @file apps/backend/src/modules/speech-scoring/services/GuestAttemptBudgetService.ts
 * @description Epic 31's own ASR guest attempt budget (Story 31-5).
 *
 * Derived from the stored result-only `ToneGateAttempt` rows per UTC day:
 *   - gate sub-cap: at most `maxScoredGateAttempts` distinct scored gate
 *     attempts per guest per UTC day (the 4th attempt makes 0 scoring calls)
 *   - speaking: `dailyShadowingTries` A1 shadowing + `dailyReadAloudTries` A2
 *     read-aloud scored takes per guest per UTC day
 *
 * `self_check` rows make no scoring call and never count. The counter resets
 * at the UTC day boundary; it owns no other epic's quota (no `IAIQuota`,
 * `AICallLog` or breaker).
 */
import { toneGateAttemptBudget } from "@mandarin/shared-types";
import type { ScoringAttemptRepository } from "../repositories/ScoringAttemptRepository.js";
import type { SpeakingAttemptFormat } from "../types/index.js";

export type QuotaKind = "gate" | "shadowing" | "read-aloud";

export interface GuestAttemptBudgetState {
  attemptsUsedToday: number;
  max: number;
  blocked: boolean;
  quotaState: string;
}

/** Guidance shown on a blocked guest gate attempt — never a pass. */
export const GATE_SELF_CHECK_NEXT_STEP =
  "You've used today's scored tone-gate attempts. Review the tone pairs and come back after the daily reset to try again — or sign in to continue.";

/** Guidance shown on a blocked guest speaking take — never a pass. */
export const SPEAKING_SELF_CHECK_NEXT_STEP =
  "You've used today's demo tries for this format. Review the prompts and come back after the daily reset to try again — or sign in to continue.";

const QUOTA_LABELS: Record<QuotaKind, string> = {
  gate: "gate attempts",
  shadowing: "shadowing tries",
  "read-aloud": "read-aloud tries",
};

/** Start of the UTC day containing `date`. */
export function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Text-only quota state; the frontend renders it verbatim. */
export function quotaStateText(kind: QuotaKind, used: number, max: number): string {
  const remaining = Math.max(0, max - used);
  return `Guest ${QUOTA_LABELS[kind]} left today: ${remaining} of ${max}`;
}

export class GuestAttemptBudgetService {
  constructor(
    private readonly attemptRepository: ScoringAttemptRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Gate sub-cap: distinct scored gate attempts since the start of the UTC day. */
  async gateBudget(ownerKey: string): Promise<GuestAttemptBudgetState> {
    const since = startOfUtcDay(this.now());
    const attemptNumbers = await this.attemptRepository.findScoredGateAttemptNumbersSince(
      ownerKey,
      since,
    );
    const attemptsUsedToday = new Set(attemptNumbers).size;
    const max = toneGateAttemptBudget.maxScoredGateAttempts;
    return {
      attemptsUsedToday,
      max,
      blocked: attemptsUsedToday >= max,
      quotaState: quotaStateText("gate", attemptsUsedToday, max),
    };
  }

  /** Speaking cap: scored takes for one format since the start of the UTC day. */
  async speakingBudget(
    ownerKey: string,
    format: SpeakingAttemptFormat,
  ): Promise<GuestAttemptBudgetState> {
    const since = startOfUtcDay(this.now());
    const attemptsUsedToday = await this.attemptRepository.countScoredAttemptsSince(
      ownerKey,
      format,
      since,
    );
    const max =
      format === "shadowing"
        ? toneGateAttemptBudget.dailyShadowingTries
        : toneGateAttemptBudget.dailyReadAloudTries;
    return {
      attemptsUsedToday,
      max,
      blocked: attemptsUsedToday >= max,
      quotaState: quotaStateText(format, attemptsUsedToday, max),
    };
  }
}
