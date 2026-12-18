/**
 * @file apps/backend/src/modules/ai/services/quota.service.ts
 * @description `QuotaService` implements `IAIQuota` (Epic 34 / Story 34-5)
 *   over the module-local counter store and flag store.
 *
 *   Consume is a PRE-call check/reserve; registered-user token totals are
 *   incremented only at the `AICallLog` write path, never here. `consume`
 *   returns a decision — the consumer throws via `toQuotaHttpException`.
 *
 *   Order of checks for a guest call (`guestKey`, no `userId`):
 *     1. Guest-spend breaker (`ai.breaker.guestCacheOnlyUntil` / Redis
 *        mirror `guestbreaker:<date>`) → `breaker_cache_only`.
 *     2. Feature meter (atomic Lua `guestConsume`):
 *        - AI generation: shared bucket `ai.total` AND per-feature sub-cap;
 *        - conversation: 1 session (first `sessionId` recorded) ≤ 5 turns/day;
 *        - tts: 2 generated calls/day;
 *        - exam_prep_summary: registered-only (guest denied);
 *        - asr: no quota row (Epic 31 owns its budget).
 *   Registered callers read `aicall:<userId>:<date>` and deny when input or
 *   output tokens are at the flag limit. A guest-less internal call (no
 *   `userId`, no `guestKey`) is allowed with `limit: null` and no counter.
 *
 *   Idempotency-Key: the memo key is claimed atomically with `SET NX EX`
 *   BEFORE evaluate() (a short-lived pending placeholder), then overwritten
 *   with the final decision (`SET EX 86400`). A concurrent duplicate waits
 *   briefly for the stored decision and returns it with `replayed: true`, so
 *   only the claim winner charges the meters.
 */

import type {
  AIFeature,
  AIQuotaConsumeRequest,
  AIQuotaDecision,
  AIQuotaState,
  IAIQuota,
} from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import type {
  AIFlagValueMap,
  AIGuestFeatureCaps,
  AIUserDailyTokenCaps,
} from "../types/ai-flags.js";
import type { FeatureFlagStore } from "./feature-flag.store.js";
import type { GuestMeter, GuestConsumeResult, QuotaCounterStore } from "./quota-counter.store.js";
import {
  keyResetAtEpochSecondsFor,
  nextUtcMidnight,
  retryAfterSecondsUntil,
  utcDateKey,
} from "./quota-time.js";

export interface QuotaServiceDeps {
  flags: FeatureFlagStore;
  counterStore: QuotaCounterStore;
  now?: () => Date;
}

const logger = createLogger("QuotaService");

const MEMO_TTL_SECONDS = 86_400;
/** Short TTL for the in-flight claim placeholder (expires if the winner dies). */
const MEMO_CLAIM_TTL_SECONDS = 10;
/** Contention wait budget: 150 polls × 10 ms (Redis); memory polls yield microtasks. */
const MEMO_WAIT_MAX_POLLS = 150;
const MEMO_WAIT_POLL_MS = 10;
const MEMO_PENDING_VALUE = JSON.stringify({ pending: true });

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

const GUEST_AI_FEATURES: ReadonlyArray<AIKeyOfFeatureCaps> = [
  "mnemonics",
  "quiz_feedback",
  "passage",
  "made_for_you",
  "explain",
];

type AIKeyOfFeatureCaps = keyof AIGuestFeatureCaps;

function isGuestAiFeature(feature: AIFeature): feature is AIKeyOfFeatureCaps {
  return (GUEST_AI_FEATURES as readonly string[]).includes(feature);
}

function parseMemo(raw: string): AIQuotaDecision | null {
  try {
    const value = JSON.parse(raw) as Partial<AIQuotaDecision>;
    if (
      typeof value === "object" &&
      value !== null &&
      typeof value.allowed === "boolean" &&
      typeof value.reason === "string" &&
      typeof value.feature === "string" &&
      typeof value.resetAt === "string"
    ) {
      return {
        allowed: value.allowed,
        reason: value.reason,
        feature: value.feature as AIFeature,
        limit: typeof value.limit === "number" ? value.limit : null,
        remaining: typeof value.remaining === "number" ? value.remaining : null,
        resetAt: value.resetAt,
        ...(typeof value.retryAfterSeconds === "number"
          ? { retryAfterSeconds: value.retryAfterSeconds }
          : {}),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function parseNumber(value: string | undefined): number {
  const parsed = Number(value ?? "0");
  return Number.isFinite(parsed) ? parsed : 0;
}

export class QuotaService implements IAIQuota {
  private readonly now: () => Date;

  constructor(private readonly deps: QuotaServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  async consume(request: AIQuotaConsumeRequest): Promise<AIQuotaDecision> {
    const now = this.now();
    const date = utcDateKey(now);
    const resetAt = nextUtcMidnight(now);
    const resetAtIso = resetAt.toISOString();
    const retryAfterSeconds = retryAfterSecondsUntil(resetAt, now);
    const units =
      typeof request.units === "number" && Number.isFinite(request.units) && request.units > 0
        ? Math.max(1, Math.floor(request.units))
        : 1;

    const owner = request.userId
      ? `user:${request.userId}`
      : request.guestKey
        ? `guest:${request.guestKey}`
        : null;
    const memoKey =
      owner !== null && request.idempotencyKey
        ? `quota:charge:${owner}:${request.idempotencyKey}`
        : null;

    const ctx = { now, date, resetAtIso, retryAfterSeconds, units };

    if (memoKey === null) {
      return this.evaluate(request, ctx);
    }

    // Atomic claim BEFORE evaluate: only the SET NX winner may charge the meters.
    const claimed = await this.deps.counterStore.setNxEx(
      memoKey,
      MEMO_PENDING_VALUE,
      MEMO_CLAIM_TTL_SECONDS,
    );
    if (!claimed) {
      const existing = await this.waitForMemoDecision(memoKey);
      if (existing !== null) {
        return { ...existing, replayed: true };
      }
      logger.warn(
        "Idempotency claim stayed pending past the wait budget — evaluating without memo",
        { feature: request.feature },
      );
      return this.evaluate(request, ctx);
    }

    const decision = await this.evaluate(request, ctx);
    await this.deps.counterStore.setEx(memoKey, JSON.stringify(decision), MEMO_TTL_SECONDS);
    return decision;
  }

  /**
   * Wait briefly for the claim winner to write the final decision. Memory
   * polling yields microtasks (no timer dependency); Redis polls on a short
   * interval. Returns null when the placeholder is still pending.
   */
  private async waitForMemoDecision(memoKey: string): Promise<AIQuotaDecision | null> {
    const isMemory = this.deps.counterStore.kind === "memory";
    for (let attempt = 0; attempt < MEMO_WAIT_MAX_POLLS; attempt += 1) {
      if (isMemory) {
        await Promise.resolve();
      } else {
        await sleep(MEMO_WAIT_POLL_MS);
      }
      const raw = await this.deps.counterStore.get(memoKey);
      if (raw === null) continue;
      const parsed = parseMemo(raw);
      if (parsed !== null) return parsed;
    }
    const raw = await this.deps.counterStore.get(memoKey);
    return raw === null ? null : parseMemo(raw);
  }

  async state(
    query: Pick<AIQuotaConsumeRequest, "feature" | "userId" | "guestKey">,
  ): Promise<AIQuotaState> {
    const now = this.now();
    const date = utcDateKey(now);
    const breaker = await this.readBreaker(now);
    const breakerState = { active: breaker.active, until: breaker.until };

    if (query.userId) {
      const limits = await this.deps.flags.get<AIUserDailyTokenCaps>("ai.quota.userDailyTokens");
      const hash = await this.deps.counterStore.hgetall(`aicall:${query.userId}:${date}`);
      return {
        feature: query.feature,
        used: {
          calls: parseNumber(hash.calls),
          inputTokens: parseNumber(hash.inputTokens),
          outputTokens: parseNumber(hash.outputTokens),
        },
        limits: { calls: null, inputTokens: limits.input, outputTokens: limits.output },
        breaker: breakerState,
      };
    }

    if (query.guestKey) {
      const { calls, limit } = await this.guestState(query.feature, query.guestKey, date);
      return {
        feature: query.feature,
        used: { calls, inputTokens: null, outputTokens: null },
        limits: { calls: limit, inputTokens: null, outputTokens: null },
        breaker: breakerState,
      };
    }

    return {
      feature: query.feature,
      used: { calls: null, inputTokens: null, outputTokens: null },
      limits: { calls: null, inputTokens: null, outputTokens: null },
      breaker: breakerState,
    };
  }

  private async evaluate(
    request: AIQuotaConsumeRequest,
    ctx: { now: Date; date: string; resetAtIso: string; retryAfterSeconds: number; units: number },
  ): Promise<AIQuotaDecision> {
    const { feature } = request;

    if (request.userId) {
      return this.consumeRegistered(feature, request.userId, ctx);
    }

    if (!request.guestKey) {
      // Guest-less internal call: allowed, no counter write.
      return {
        allowed: true,
        reason: "ok",
        feature,
        limit: null,
        remaining: null,
        resetAt: ctx.resetAtIso,
      };
    }

    const breaker = await this.readBreaker(ctx.now);
    if (breaker.active) {
      return {
        allowed: false,
        reason: "breaker_cache_only",
        feature,
        limit: null,
        remaining: 0,
        resetAt: ctx.resetAtIso,
        retryAfterSeconds: ctx.retryAfterSeconds,
      };
    }

    return this.consumeGuest(feature, request, ctx);
  }

  private async consumeRegistered(
    feature: AIFeature,
    userId: string,
    ctx: { date: string; resetAtIso: string; retryAfterSeconds: number },
  ): Promise<AIQuotaDecision> {
    const limits = await this.deps.flags.get<AIUserDailyTokenCaps>("ai.quota.userDailyTokens");
    const hash = await this.deps.counterStore.hgetall(`aicall:${userId}:${ctx.date}`);
    const inputTokens = parseNumber(hash.inputTokens);
    const outputTokens = parseNumber(hash.outputTokens);

    if (inputTokens >= limits.input || outputTokens >= limits.output) {
      const limit = inputTokens >= limits.input ? limits.input : limits.output;
      return {
        allowed: false,
        reason: "user_budget_exhausted",
        feature,
        limit,
        remaining: 0,
        resetAt: ctx.resetAtIso,
        retryAfterSeconds: ctx.retryAfterSeconds,
      };
    }

    const remaining = Math.min(limits.input - inputTokens, limits.output - outputTokens);
    return {
      allowed: true,
      reason: "ok",
      feature,
      limit: null,
      remaining,
      resetAt: ctx.resetAtIso,
    };
  }

  private async consumeGuest(
    feature: AIFeature,
    request: AIQuotaConsumeRequest,
    ctx: { now: Date; date: string; resetAtIso: string; retryAfterSeconds: number; units: number },
  ): Promise<AIQuotaDecision> {
    const guestKey = request.guestKey as string;
    const hashKey = `guestquota:${ctx.date}:${guestKey}`;
    const resetAtEpoch = keyResetAtEpochSecondsFor(ctx.now);

    if (feature === "asr") {
      // ASR guest budget belongs to Epic 31 (`toneGateAttemptBudget`); no quota row here.
      return {
        allowed: true,
        reason: "ok",
        feature,
        limit: null,
        remaining: null,
        resetAt: ctx.resetAtIso,
      };
    }

    if (feature === "exam_prep_summary") {
      return {
        allowed: false,
        reason: "guest_quota_exhausted",
        feature,
        limit: 0,
        remaining: 0,
        resetAt: ctx.resetAtIso,
        retryAfterSeconds: ctx.retryAfterSeconds,
      };
    }

    if (feature === "tts") {
      const cap = await this.deps.flags.get<number>("ai.quota.guestTtsPerDay");
      const result = await this.deps.counterStore.guestConsume(
        hashKey,
        [{ field: "tts.calls", cap, amount: ctx.units }],
        resetAtEpoch,
      );
      if (result.allowed) {
        return {
          allowed: true,
          reason: "ok",
          feature,
          limit: cap,
          remaining: result.remaining["tts.calls"] ?? 0,
          resetAt: ctx.resetAtIso,
        };
      }
      return {
        allowed: false,
        reason: "tts_quota_exhausted",
        feature,
        limit: cap,
        remaining: 0,
        resetAt: ctx.resetAtIso,
        retryAfterSeconds: ctx.retryAfterSeconds,
      };
    }

    if (feature === "conversation") {
      return this.consumeGuestConversation(hashKey, request, resetAtEpoch, ctx);
    }

    if (isGuestAiFeature(feature)) {
      const bucket = await this.deps.flags.get<number>("ai.quota.guestAiBucketPerDay");
      const featureCaps = await this.deps.flags.get<AIGuestFeatureCaps>(
        "ai.quota.guestFeaturePerDay",
      );
      const subCap = featureCaps[feature];
      const bucketField = "ai.total";
      const featureField = `ai.${feature}`;
      const meters: GuestMeter[] = [
        { field: bucketField, cap: bucket, amount: ctx.units },
        { field: featureField, cap: subCap, amount: ctx.units },
      ];
      const result = await this.deps.counterStore.guestConsume(hashKey, meters, resetAtEpoch);
      if (result.allowed) {
        const bucketRemaining = result.remaining[bucketField] ?? 0;
        const featureRemaining = result.remaining[featureField] ?? 0;
        return {
          allowed: true,
          reason: "ok",
          feature,
          limit: subCap,
          remaining: Math.min(bucketRemaining, featureRemaining),
          resetAt: ctx.resetAtIso,
        };
      }
      return {
        allowed: false,
        reason: "guest_quota_exhausted",
        feature,
        limit: result.exceededField === bucketField ? bucket : subCap,
        remaining: 0,
        resetAt: ctx.resetAtIso,
        retryAfterSeconds: ctx.retryAfterSeconds,
      };
    }

    // Any unhandled surface: treat as allowed with no meter.
    return {
      allowed: true,
      reason: "ok",
      feature,
      limit: null,
      remaining: null,
      resetAt: ctx.resetAtIso,
    };
  }

  private async consumeGuestConversation(
    hashKey: string,
    request: AIQuotaConsumeRequest,
    resetAtEpoch: number,
    ctx: { resetAtIso: string; retryAfterSeconds: number; units: number },
  ): Promise<AIQuotaDecision> {
    const feature: AIFeature = "conversation";
    const caps = await this.deps.flags.get<AIFlagValueMap["ai.quota.guestConversation"]>(
      "ai.quota.guestConversation",
    );
    const hash = await this.deps.counterStore.hgetall(hashKey);
    const hasRecordedSession = Object.prototype.hasOwnProperty.call(hash, "conv.sessionId");
    const storedSession = hash["conv.sessionId"] ?? null;
    const incomingSession = request.sessionId ?? null;

    const isNewSession =
      !hasRecordedSession ||
      (storedSession !== null && incomingSession !== null && incomingSession !== storedSession);

    let result: GuestConsumeResult;
    if (isNewSession) {
      result = await this.deps.counterStore.guestConsume(
        hashKey,
        [
          { field: "conv.sessions", cap: caps.sessionsPerDay, amount: 1 },
          { field: "conv.turns", cap: caps.turnsPerSession, amount: ctx.units },
        ],
        resetAtEpoch,
      );
      if (result.allowed) {
        await this.deps.counterStore.setHashField(
          hashKey,
          "conv.sessionId",
          incomingSession ?? "",
          resetAtEpoch,
        );
        return {
          allowed: true,
          reason: "ok",
          feature,
          limit: caps.turnsPerSession,
          remaining: result.remaining["conv.turns"] ?? 0,
          resetAt: ctx.resetAtIso,
        };
      }
      const limit =
        result.exceededField === "conv.sessions" ? caps.sessionsPerDay : caps.turnsPerSession;
      return {
        allowed: false,
        reason: "conversation_quota_exhausted",
        feature,
        limit,
        remaining: 0,
        resetAt: ctx.resetAtIso,
        retryAfterSeconds: ctx.retryAfterSeconds,
      };
    }

    result = await this.deps.counterStore.guestConsume(
      hashKey,
      [{ field: "conv.turns", cap: caps.turnsPerSession, amount: ctx.units }],
      resetAtEpoch,
    );
    if (result.allowed) {
      return {
        allowed: true,
        reason: "ok",
        feature,
        limit: caps.turnsPerSession,
        remaining: result.remaining["conv.turns"] ?? 0,
        resetAt: ctx.resetAtIso,
      };
    }
    return {
      allowed: false,
      reason: "conversation_quota_exhausted",
      feature,
      limit: caps.turnsPerSession,
      remaining: 0,
      resetAt: ctx.resetAtIso,
      retryAfterSeconds: ctx.retryAfterSeconds,
    };
  }

  private async guestState(
    feature: AIFeature,
    guestKey: string,
    date: string,
  ): Promise<{ calls: number | null; limit: number | null }> {
    const hashKey = `guestquota:${date}:${guestKey}`;

    if (isGuestAiFeature(feature)) {
      const featureCaps = await this.deps.flags.get<AIGuestFeatureCaps>(
        "ai.quota.guestFeaturePerDay",
      );
      const hash = await this.deps.counterStore.hgetall(hashKey);
      return {
        calls: parseNumber(hash[`ai.${feature}`]),
        limit: featureCaps[feature],
      };
    }

    if (feature === "tts") {
      const cap = await this.deps.flags.get<number>("ai.quota.guestTtsPerDay");
      const hash = await this.deps.counterStore.hgetall(hashKey);
      return { calls: parseNumber(hash["tts.calls"]), limit: cap };
    }

    if (feature === "conversation") {
      const caps = await this.deps.flags.get<AIFlagValueMap["ai.quota.guestConversation"]>(
        "ai.quota.guestConversation",
      );
      const hash = await this.deps.counterStore.hgetall(hashKey);
      return { calls: parseNumber(hash["conv.turns"]), limit: caps.turnsPerSession };
    }

    if (feature === "exam_prep_summary") {
      return { calls: 0, limit: 0 };
    }

    return { calls: null, limit: null };
  }

  private async readBreaker(now: Date): Promise<{ active: boolean; until: string | null }> {
    const flagValue = await this.deps.flags.get<string | null>("ai.breaker.guestCacheOnlyUntil");
    let flagUntil: Date | null = null;
    if (typeof flagValue === "string") {
      const parsed = new Date(flagValue);
      if (!Number.isNaN(parsed.getTime())) {
        flagUntil = parsed;
      }
    }

    if (flagUntil !== null && flagUntil.getTime() > now.getTime()) {
      return { active: true, until: flagUntil.toISOString() };
    }

    const mirrorKey = `guestbreaker:${utcDateKey(now)}`;
    const mirror = await this.deps.counterStore.get(mirrorKey);
    if (mirror !== null) {
      const until =
        flagUntil !== null && flagUntil.getTime() > now.getTime()
          ? flagUntil
          : nextUtcMidnight(now);
      return { active: true, until: until.toISOString() };
    }

    return { active: false, until: null };
  }
}
