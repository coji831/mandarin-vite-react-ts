/**
 * @file apps/backend/src/modules/assistant/__tests__/guest-conversation-quota.fixture.ts
 * @description Injected `IAIQuota` fixture for the assistant turn gate (Epic 43 / Story 43-03). Per the
 *   epic's rule the counter is injected, not Epic 43's own. This fixture applies Epic 34's guest
 *   conversation rule to the consume request fields: one distinct `sessionId` per guest per day, at
 *   most five turns per day, and a registered `userId` checked against a per-user budget flag. The
 *   `idempotencyKey` memo answers a repeat consume without charging it again, as `QuotaService` does.
 *   The real `AICallLog`-backed counter is verified by Epic 34's `quota.service.test.ts` (the session
 *   and turn matrix) and its contract tests, not here.
 */

import type {
  AIQuotaConsumeRequest,
  AIQuotaDecision,
  AIQuotaState,
  IAIQuota,
} from "@mandarin/shared-types";

const GUEST_SESSIONS_PER_DAY = 1;
const GUEST_TURNS_PER_DAY = 5;
const RESET_AT = "2026-12-22T00:00:00.000Z";

export class GuestConversationQuotaFixture implements IAIQuota {
  /** Every consume request received, in order. Used to assert what the turn gate sends. */
  readonly requests: AIQuotaConsumeRequest[] = [];

  private readonly sessionsByGuest = new Map<string, Set<string>>();
  private readonly turnsByGuest = new Map<string, number>();
  private readonly memo = new Map<string, AIQuotaDecision>();
  /** When true, every registered consume is denied as `user_budget_exhausted`. */
  userBudgetExhausted = false;

  async consume(request: AIQuotaConsumeRequest): Promise<AIQuotaDecision> {
    this.requests.push(request);

    const memoKey =
      request.idempotencyKey && (request.userId ?? request.guestKey)
        ? `${request.userId ?? request.guestKey}:${request.idempotencyKey}`
        : null;
    if (memoKey !== null) {
      const memoised = this.memo.get(memoKey);
      if (memoised !== undefined) {
        return { ...memoised, replayed: true };
      }
    }

    const decision = this.evaluate(request);
    if (memoKey !== null) {
      this.memo.set(memoKey, decision);
    }
    return decision;
  }

  async state(
    query: Pick<AIQuotaConsumeRequest, "feature" | "userId" | "guestKey">,
  ): Promise<AIQuotaState> {
    const used = query.guestKey ? (this.turnsByGuest.get(query.guestKey) ?? 0) : null;
    return {
      feature: query.feature,
      used: { calls: used, inputTokens: null, outputTokens: null },
      limits: {
        calls: query.guestKey ? GUEST_TURNS_PER_DAY : null,
        inputTokens: null,
        outputTokens: null,
      },
      breaker: { active: false, until: null },
    };
  }

  private evaluate(request: AIQuotaConsumeRequest): AIQuotaDecision {
    const base = { feature: "conversation" as const, resetAt: RESET_AT };

    if (request.userId) {
      if (this.userBudgetExhausted) {
        return {
          ...base,
          allowed: false,
          reason: "user_budget_exhausted",
          limit: null,
          remaining: 0,
          retryAfterSeconds: 60,
        };
      }
      return { ...base, allowed: true, reason: "ok", limit: null, remaining: null };
    }

    const guestKey = request.guestKey;
    if (!guestKey) {
      return { ...base, allowed: true, reason: "ok", limit: null, remaining: null };
    }

    const sessions = this.sessionsByGuest.get(guestKey) ?? new Set<string>();
    const sessionId = request.sessionId ?? "";
    const isNewSession = !sessions.has(sessionId);
    if (isNewSession && sessions.size >= GUEST_SESSIONS_PER_DAY) {
      return {
        ...base,
        allowed: false,
        reason: "conversation_quota_exhausted",
        limit: GUEST_SESSIONS_PER_DAY,
        remaining: 0,
        retryAfterSeconds: 60,
      };
    }

    const turns = this.turnsByGuest.get(guestKey) ?? 0;
    if (turns >= GUEST_TURNS_PER_DAY) {
      return {
        ...base,
        allowed: false,
        reason: "conversation_quota_exhausted",
        limit: GUEST_TURNS_PER_DAY,
        remaining: 0,
        retryAfterSeconds: 60,
      };
    }

    sessions.add(sessionId);
    this.sessionsByGuest.set(guestKey, sessions);
    this.turnsByGuest.set(guestKey, turns + (request.units ?? 1));
    return {
      ...base,
      allowed: true,
      reason: "ok",
      limit: GUEST_TURNS_PER_DAY,
      remaining: GUEST_TURNS_PER_DAY - (turns + (request.units ?? 1)),
    };
  }
}
