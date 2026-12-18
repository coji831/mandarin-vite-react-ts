/**
 * @file apps/backend/src/modules/ai/__tests__/quota.service.test.ts
 * @description Unit tests for `QuotaService` (`IAIQuota`, Epic 34 / Story
 *   34-5) with a fake flag store and the in-memory counter store: every
 *   reason code, bucket + sub-cap interaction, conversation session/turn
 *   matrix, TTS, registered budget, breaker read, idempotency memo, state and
 *   the guest-less internal call.
 */
import { describe, it, expect } from "vitest";
import { QuotaService } from "../services/quota.service.js";
import { FeatureFlagStore } from "../services/feature-flag.store.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import { InMemoryQuotaCounterStore } from "../services/quota-counter.store.js";
import type { AIFlagKey } from "../types/ai-flags.js";

class FakeFlags extends FeatureFlagStore {
  constructor(private readonly overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
    super();
  }
  async get<T>(key: AIFlagKey): Promise<T> {
    const value = key in this.overrides ? this.overrides[key] : buildAIFlagDefaults()[key];
    return value as T;
  }
  async set(): Promise<void> {
    /* unused */
  }
  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    return buildAIFlagDefaults();
  }
}

const NOW_MS = Date.parse("2026-12-18T10:00:00.000Z");
const NEXT_DAY_MS = Date.parse("2026-12-19T10:00:00.000Z");

function setup(overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
  let nowMs = NOW_MS;
  const store = new InMemoryQuotaCounterStore({ now: () => nowMs });
  const service = new QuotaService({
    flags: new FakeFlags(overrides),
    counterStore: store,
    now: () => new Date(nowMs),
  });
  return {
    service,
    store,
    setNow: (ms: number) => {
      nowMs = ms;
    },
  };
}

const GUEST = "a1b2c3d4e5f60718";
const USER = "user-1";

describe("QuotaService.consume — guest AI generation (Story 34-5)", () => {
  it("allows a first passage then denies the 2nd (sub-cap) with bucket remaining", async () => {
    const { service, store } = setup();

    const first = await service.consume({ feature: "passage", guestKey: GUEST });
    expect(first).toEqual({
      allowed: true,
      reason: "ok",
      feature: "passage",
      limit: 1,
      remaining: 0,
      resetAt: "2026-12-19T00:00:00.000Z",
    });

    const second = await service.consume({ feature: "passage", guestKey: GUEST });
    expect(second).toMatchObject({
      allowed: false,
      reason: "guest_quota_exhausted",
      feature: "passage",
      limit: 1,
      remaining: 0,
      resetAt: "2026-12-19T00:00:00.000Z",
      retryAfterSeconds: 14 * 3600,
    });

    const hash = await store.hgetall(`guestquota:2026-12-18:${GUEST}`);
    expect(hash).toEqual({ "ai.total": "1", "ai.passage": "1" });
  });

  it("shares the 5/day bucket across features and denies once the bucket is spent", async () => {
    const { service, store } = setup();

    for (let i = 0; i < 5; i += 1) {
      const decision = await service.consume({ feature: "mnemonics", guestKey: GUEST });
      expect(decision.allowed).toBe(true);
    }

    const denied = await service.consume({ feature: "quiz_feedback", guestKey: GUEST });
    expect(denied).toMatchObject({
      allowed: false,
      reason: "guest_quota_exhausted",
      limit: 5,
      remaining: 0,
    });
    const hash = await store.hgetall(`guestquota:2026-12-18:${GUEST}`);
    expect(hash["ai.total"]).toBe("5");
    expect(hash["ai.quiz_feedback"]).toBeUndefined();
  });

  it("reports the remaining headroom as the min of bucket and sub-cap", async () => {
    const { service } = setup();
    const decision = await service.consume({ feature: "mnemonics", guestKey: GUEST });
    expect(decision.allowed).toBe(true);
    expect(decision.limit).toBe(5);
    expect(decision.remaining).toBe(4);
  });

  it("denies units > 1 exceeding the cap without incrementing", async () => {
    const { service, store } = setup();
    const denied = await service.consume({ feature: "passage", guestKey: GUEST, units: 2 });
    expect(denied.allowed).toBe(false);
    expect(denied.reason).toBe("guest_quota_exhausted");
    expect(await store.hgetall(`guestquota:2026-12-18:${GUEST}`)).toEqual({});
  });

  it("applies flag overrides for the bucket and sub-caps", async () => {
    const { service } = setup({
      "ai.quota.guestAiBucketPerDay": 2,
      "ai.quota.guestFeaturePerDay": {
        mnemonics: 5,
        quiz_feedback: 3,
        passage: 1,
        made_for_you: 1,
        explain: 5,
      },
    });

    expect((await service.consume({ feature: "mnemonics", guestKey: GUEST })).allowed).toBe(true);
    const second = await service.consume({ feature: "mnemonics", guestKey: GUEST });
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    const third = await service.consume({ feature: "explain", guestKey: GUEST });
    expect(third.allowed).toBe(false);
    expect(third.limit).toBe(2);
  });
});

describe("QuotaService.consume — guest TTS / conversation / registered-only (Story 34-5)", () => {
  it("enforces the 2/day TTS meter", async () => {
    const { service } = setup();
    expect((await service.consume({ feature: "tts", guestKey: GUEST })).allowed).toBe(true);
    expect((await service.consume({ feature: "tts", guestKey: GUEST })).remaining).toBe(0);
    const third = await service.consume({ feature: "tts", guestKey: GUEST });
    expect(third).toMatchObject({
      allowed: false,
      reason: "tts_quota_exhausted",
      limit: 2,
      remaining: 0,
    });
  });

  it("runs the conversation session/turn matrix and resets on the next day", async () => {
    const { service, store, setNow } = setup();

    const first = await service.consume({
      feature: "conversation",
      guestKey: GUEST,
      sessionId: "s1",
    });
    expect(first.allowed).toBe(true);
    expect(first.limit).toBe(5);
    expect(first.remaining).toBe(4);

    for (let turn = 2; turn <= 5; turn += 1) {
      const decision = await service.consume({
        feature: "conversation",
        guestKey: GUEST,
        sessionId: "s1",
      });
      expect(decision.allowed).toBe(true);
    }

    // Turn 6 in the same session → denied.
    const sixth = await service.consume({
      feature: "conversation",
      guestKey: GUEST,
      sessionId: "s1",
    });
    expect(sixth).toMatchObject({
      allowed: false,
      reason: "conversation_quota_exhausted",
      limit: 5,
      remaining: 0,
    });

    // A new session the same day → denied by the 1-session cap.
    const newSession = await service.consume({
      feature: "conversation",
      guestKey: GUEST,
      sessionId: "s2",
    });
    expect(newSession).toMatchObject({
      allowed: false,
      reason: "conversation_quota_exhausted",
      limit: 1,
      remaining: 0,
    });

    const hash = await store.hgetall(`guestquota:2026-12-18:${GUEST}`);
    expect(hash["conv.sessions"]).toBe("1");
    expect(hash["conv.turns"]).toBe("5");
    expect(hash["conv.sessionId"]).toBe("s1");

    // Next day → keys roll, a session is allowed again.
    setNow(NEXT_DAY_MS);
    const nextDay = await service.consume({
      feature: "conversation",
      guestKey: GUEST,
      sessionId: "s1",
    });
    expect(nextDay.allowed).toBe(true);
    expect(nextDay.remaining).toBe(4);
  });

  it("treats exam_prep_summary as registered-only for guests (no counter write)", async () => {
    const { service, store } = setup();
    const denied = await service.consume({ feature: "exam_prep_summary", guestKey: GUEST });
    expect(denied).toMatchObject({
      allowed: false,
      reason: "guest_quota_exhausted",
      limit: 0,
      remaining: 0,
    });
    expect(await store.hgetall(`guestquota:2026-12-18:${GUEST}`)).toEqual({});

    const registered = await service.consume({ feature: "exam_prep_summary", userId: USER });
    expect(registered.allowed).toBe(true);
  });

  it("passes asr through without a guest meter (Epic 31 owns the ASR budget)", async () => {
    const { service, store } = setup();
    const decision = await service.consume({ feature: "asr", guestKey: GUEST });
    expect(decision).toMatchObject({
      allowed: true,
      reason: "ok",
      limit: null,
      remaining: null,
    });
    expect(await store.hgetall(`guestquota:2026-12-18:${GUEST}`)).toEqual({});
  });

  it("allows a guest-less internal call with limit null and no counter write", async () => {
    const { service, store } = setup();
    const decision = await service.consume({ feature: "mnemonics" });
    expect(decision).toMatchObject({
      allowed: true,
      reason: "ok",
      limit: null,
      remaining: null,
    });
    expect(await store.hgetall(`guestquota:2026-12-18:na`)).toEqual({});
  });
});

describe("QuotaService.consume — registered user budget (Story 34-5)", () => {
  it("reads aicall:<userId>:<date> and denies at the input/output token caps", async () => {
    const { service, store } = setup();
    const key = `aicall:${USER}:2026-12-18`;
    const resetEpoch = Math.floor(Date.UTC(2026, 11, 19, 1, 0, 0, 0) / 1000);

    const fresh = await service.consume({ feature: "mnemonics", userId: USER });
    expect(fresh).toMatchObject({
      allowed: true,
      reason: "ok",
      limit: null,
      remaining: 50_000,
    });

    await store.incrementHash(key, "inputTokens", 100_000, resetEpoch);
    const inputDenied = await service.consume({ feature: "passage", userId: USER });
    expect(inputDenied).toMatchObject({
      allowed: false,
      reason: "user_budget_exhausted",
      limit: 100_000,
      remaining: 0,
    });

    const outputStore = setup().store;
    const outputKey = `aicall:${USER}:2026-12-18`;
    await outputStore.incrementHash(outputKey, "outputTokens", 50_000, resetEpoch);
    const outputService = new QuotaService({
      flags: new FakeFlags(),
      counterStore: outputStore,
      now: () => new Date(NOW_MS),
    });
    const outputDenied = await outputService.consume({ feature: "passage", userId: USER });
    expect(outputDenied).toMatchObject({
      allowed: false,
      reason: "user_budget_exhausted",
      limit: 50_000,
    });
  });

  it("never writes counters at consume for registered users", async () => {
    const { service, store } = setup();
    await service.consume({ feature: "mnemonics", userId: USER });
    expect(await store.hgetall(`aicall:${USER}:2026-12-18`)).toEqual({});
  });
});

describe("QuotaService.consume — guest-spend breaker (Story 34-5)", () => {
  const future = "2026-12-18T23:59:59.000Z";

  it("denies guest generation with breaker_cache_only while the flag is in the future", async () => {
    const { service, store } = setup({ "ai.breaker.guestCacheOnlyUntil": future });

    const denied = await service.consume({ feature: "mnemonics", guestKey: GUEST });
    expect(denied).toMatchObject({
      allowed: false,
      reason: "breaker_cache_only",
      limit: null,
      remaining: 0,
    });
    expect(await store.hgetall(`guestquota:2026-12-18:${GUEST}`)).toEqual({});

    // Registered users and guest-less internal calls are unaffected.
    expect((await service.consume({ feature: "mnemonics", userId: USER })).allowed).toBe(true);
    expect((await service.consume({ feature: "mnemonics" })).allowed).toBe(true);
  });

  it("treats a past flag timestamp as a passive reset", async () => {
    const { service } = setup({ "ai.breaker.guestCacheOnlyUntil": "2026-12-18T09:00:00.000Z" });
    expect((await service.consume({ feature: "mnemonics", guestKey: GUEST })).allowed).toBe(true);
  });

  it("honours the Redis mirror when the flag row is empty", async () => {
    const { service, store } = setup();
    await store.setNxEx("guestbreaker:2026-12-18", "1", 3600);

    const denied = await service.consume({ feature: "tts", guestKey: GUEST });
    expect(denied.allowed).toBe(false);
    expect(denied.reason).toBe("breaker_cache_only");
  });
});

describe("QuotaService.consume — Idempotency-Key memo (Story 34-5)", () => {
  it("returns the memo with replayed:true and charges once", async () => {
    const { service, store } = setup();

    const first = await service.consume({
      feature: "mnemonics",
      guestKey: GUEST,
      idempotencyKey: "req-1",
    });
    expect(first.allowed).toBe(true);
    expect(first.replayed).toBeUndefined();

    const replay = await service.consume({
      feature: "mnemonics",
      guestKey: GUEST,
      idempotencyKey: "req-1",
    });
    expect(replay.allowed).toBe(true);
    expect(replay.replayed).toBe(true);
    expect(replay.remaining).toBe(first.remaining);

    const hash = await store.hgetall(`guestquota:2026-12-18:${GUEST}`);
    expect(hash["ai.total"]).toBe("1");
    const memo = await store.get(`quota:charge:guest:${GUEST}:req-1`);
    expect(memo).not.toBeNull();
    expect(JSON.parse(memo as string)).toMatchObject({ allowed: true, reason: "ok" });
  });

  it("replays a denied decision without charging again", async () => {
    const { service, store } = setup();
    const firstAllow = await service.consume({
      feature: "passage",
      guestKey: GUEST,
      idempotencyKey: "req-allow",
    });
    expect(firstAllow.allowed).toBe(true);

    const denied = await service.consume({
      feature: "passage",
      guestKey: GUEST,
      idempotencyKey: "req-deny",
    });
    expect(denied.allowed).toBe(false);
    expect(denied.reason).toBe("guest_quota_exhausted");

    const replay = await service.consume({
      feature: "passage",
      guestKey: GUEST,
      idempotencyKey: "req-deny",
    });
    expect(replay.allowed).toBe(false);
    expect(replay.replayed).toBe(true);

    const hash = await store.hgetall(`guestquota:2026-12-18:${GUEST}`);
    expect(hash["ai.passage"]).toBe("1");
  });

  it("charges exactly once for concurrent calls with the same Idempotency-Key", async () => {
    const { service, store } = setup();

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        service.consume({
          feature: "mnemonics",
          guestKey: GUEST,
          idempotencyKey: "race-1",
        }),
      ),
    );

    expect(results.filter((decision) => decision.replayed !== true)).toHaveLength(1);
    expect(results.filter((decision) => decision.replayed === true)).toHaveLength(4);
    for (const decision of results) {
      expect(decision.allowed).toBe(true);
      expect(decision.reason).toBe("ok");
      expect(decision.limit).toBe(5);
      expect(decision.remaining).toBe(4);
    }

    const hash = await store.hgetall(`guestquota:2026-12-18:${GUEST}`);
    expect(hash).toEqual({ "ai.total": "1", "ai.mnemonics": "1" });
  });

  it("memoises registered-user decisions by user owner", async () => {
    const { service } = setup();
    const first = await service.consume({
      feature: "quiz_feedback",
      userId: USER,
      idempotencyKey: "req-u1",
    });
    const replay = await service.consume({
      feature: "quiz_feedback",
      userId: USER,
      idempotencyKey: "req-u1",
    });
    expect(first.allowed).toBe(true);
    expect(replay.replayed).toBe(true);
  });
});

describe("QuotaService.state (Story 34-5)", () => {
  it("reports guest used/limits/breaker", async () => {
    const { service } = setup();
    await service.consume({ feature: "mnemonics", guestKey: GUEST });
    await service.consume({ feature: "mnemonics", guestKey: GUEST });

    const state = await service.state({ feature: "mnemonics", guestKey: GUEST });
    expect(state).toEqual({
      feature: "mnemonics",
      used: { calls: 2, inputTokens: null, outputTokens: null },
      limits: { calls: 5, inputTokens: null, outputTokens: null },
      breaker: { active: false, until: null },
    });
  });

  it("reports registered token usage/limits and the breaker state", async () => {
    const { service, store } = setup({
      "ai.breaker.guestCacheOnlyUntil": "2026-12-18T23:59:59.000Z",
    });
    const resetEpoch = Math.floor(Date.UTC(2026, 11, 19, 1, 0, 0, 0) / 1000);
    await store.incrementHash(`aicall:${USER}:2026-12-18`, "calls", 3, resetEpoch);
    await store.incrementHash(`aicall:${USER}:2026-12-18`, "inputTokens", 1000, resetEpoch);
    await store.incrementHash(`aicall:${USER}:2026-12-18`, "outputTokens", 200, resetEpoch);

    const state = await service.state({ feature: "passage", userId: USER });
    expect(state).toEqual({
      feature: "passage",
      used: { calls: 3, inputTokens: 1000, outputTokens: 200 },
      limits: { calls: null, inputTokens: 100_000, outputTokens: 50_000 },
      breaker: { active: true, until: "2026-12-18T23:59:59.000Z" },
    });
  });

  it("reports tts/conversation/asr/exam-prepass state and guest-less nulls", async () => {
    const { service } = setup();
    await service.consume({ feature: "tts", guestKey: GUEST });
    expect(await service.state({ feature: "tts", guestKey: GUEST })).toMatchObject({
      used: { calls: 1 },
      limits: { calls: 2 },
    });

    await service.consume({ feature: "conversation", guestKey: GUEST, sessionId: "s1" });
    expect(await service.state({ feature: "conversation", guestKey: GUEST })).toMatchObject({
      used: { calls: 1 },
      limits: { calls: 5 },
    });

    expect(await service.state({ feature: "asr", guestKey: GUEST })).toMatchObject({
      used: { calls: null },
      limits: { calls: null },
    });

    expect(await service.state({ feature: "exam_prep_summary", guestKey: GUEST })).toMatchObject({
      used: { calls: 0 },
      limits: { calls: 0 },
    });

    expect(await service.state({ feature: "mnemonics" })).toMatchObject({
      used: { calls: null, inputTokens: null, outputTokens: null },
      limits: { calls: null, inputTokens: null, outputTokens: null },
    });
  });
});
