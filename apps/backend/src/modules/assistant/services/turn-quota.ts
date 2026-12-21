/**
 * @file apps/backend/src/modules/assistant/services/turn-quota.ts
 * @description Quota gate for assistant turns (Epic 43 / Story 43-03, AC2). Each turn consumes one
 *   unit of Epic 34's `IAIQuota` under feature `conversation` before its model call. The consume
 *   carries the turn's `sessionId` (the guest one-session rule in `QuotaService` needs it) and the
 *   `turnId` as the idempotency key, so one turn is charged once. There is no Epic 43-local counter.
 *   A denied decision becomes a `TurnQuotaRefusedError`; the controller maps it to the POST refusal.
 */

import type { AIQuotaDecision, IAIQuota, QuotaDecisionReason } from "@mandarin/shared-types";
import type { ConversationOwner } from "../types/conversation-memory.js";
import type { TurnQuotaErrorBody } from "../types/turns.js";

/** The turn gate's single feature. Matches `AI_FEATURES` in `@mandarin/shared-types`. */
export const TURN_QUOTA_FEATURE = "conversation" as const;

/** Units charged per turn (the consume `units` field; one turn is one unit). */
const TURN_QUOTA_UNITS = 1;

/** Thrown when `IAIQuota.consume` denies a turn. Carries the decision for the boundary mapping. */
export class TurnQuotaRefusedError extends Error {
  readonly decision: AIQuotaDecision;

  constructor(decision: AIQuotaDecision) {
    super(`Failed to start assistant turn: quota refused (${decision.reason})`);
    this.name = "TurnQuotaRefusedError";
    this.decision = decision;
  }
}

function refusalMessage(reason: QuotaDecisionReason): string {
  switch (reason) {
    case "conversation_quota_exhausted":
      return "Failed to start assistant turn: conversation quota exhausted";
    case "guest_quota_exhausted":
      return "Failed to start assistant turn: guest quota exhausted";
    case "user_budget_exhausted":
      return "Failed to start assistant turn: daily AI budget exhausted";
    case "breaker_cache_only":
      return "Failed to start assistant turn: AI generation is cache-only right now";
    case "tts_quota_exhausted":
      return "Failed to start assistant turn: quota exhausted";
    case "ok":
      return "Failed to start assistant turn: quota allows the turn";
  }
}

/** Maps a quota decision reason to the turn's `{code, message}` error body. */
export function turnQuotaErrorBody(decision: AIQuotaDecision): TurnQuotaErrorBody {
  return { code: decision.reason, message: refusalMessage(decision.reason) };
}

/** The owner scope passed to `IAIQuota`: a registered `userId`, or a server-derived `guestKey`. */
function ownerScope(owner: ConversationOwner): { userId: string } | { guestKey: string } {
  return "userId" in owner ? { userId: owner.userId } : { guestKey: owner.guestKey };
}

/**
 * Consumes one turn from the quota before the model runs. Resolves with the allowed decision, or
 * throws `TurnQuotaRefusedError` when the decision is denied. A retry of the same `turnId` is
 * answered from the quota's idempotency memo and is not charged again.
 */
export async function consumeTurnQuota(
  quota: IAIQuota,
  input: { owner: ConversationOwner; sessionId: string; turnId: string },
): Promise<AIQuotaDecision> {
  const decision = await quota.consume({
    feature: TURN_QUOTA_FEATURE,
    ...ownerScope(input.owner),
    sessionId: input.sessionId,
    idempotencyKey: input.turnId,
    units: TURN_QUOTA_UNITS,
  });
  if (!decision.allowed) {
    throw new TurnQuotaRefusedError(decision);
  }
  return decision;
}
