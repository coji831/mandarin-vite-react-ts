/**
 * @file apps/backend/src/modules/ai/__tests__/ai-breaker.service.test.ts
 * @description Unit tests for `AiBreakerService` + the writer breaker hook
 *   (Epic 34 / Story 34-8) with a fake flag store, the in-memory counter store
 *   and a controllable clock: trip at threshold, idempotent trip (one write),
 *   cache-only for the rest of the UTC day, passive reset at UTC midnight,
 *   manual kill switch (far-future flag), DB-write-failed (Redis-only) and
 *   Redis-absent (flag-only) survival, registered calls never increment
 *   `guestspend`, and the TTS `breaker_cache_only` → 429 `AI_CACHE_ONLY`
 *   mapping.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import { AiBreakerService, endOfUtcDayForDateKey } from "../services/ai-breaker.service.js";
import { QuotaService } from "../services/quota.service.js";
import { AICallLogWriter } from "../services/ai-call-log-writer.service.js";
import { toQuotaHttpException } from "../nest/ai-quota.http.js";
import { FeatureFlagStore } from "../services/feature-flag.store.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import { InMemoryQuotaCounterStore } from "../services/quota-counter.store.js";
import type { AIFlagKey } from "../types/ai-flags.js";
import type { AICallLogEntry, AICallLogInsert } from "../types/ai-call-log.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";

const NOW_MS = Date.parse("2026-12-18T10:00:00.000Z");
const NEXT_DAY_MS = Date.parse("2026-12-19T10:00:00.000Z");
const GUEST = "a1b2c3d4e5f60718";
const USER = "user-1";
const DAY_END = "2026-12-19T00:00:00.000Z";

/** Sample numbers for these tests, independent of the shipped defaults. */
const PINNED: Partial<Record<AIFlagKey, unknown>> = {
  "ai.cost.guestDailyBreakerUsd": 10,
};

class FakeFlags extends FeatureFlagStore {
  readonly sets: Array<{ key: AIFlagKey; value: unknown }> = [];
  private readonly values: Map<AIFlagKey, unknown>;
  failSet = false;

  constructor(overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
    super();
    const defaults = buildAIFlagDefaults();
    this.values = new Map(Object.entries(defaults) as Array<[AIFlagKey, unknown]>);
    for (const [key, value] of Object.entries({ ...PINNED, ...overrides })) {
      this.values.set(key as AIFlagKey, value);
    }
  }

  async get<T>(key: AIFlagKey): Promise<T> {
    return this.values.get(key) as T;
  }

  async set(key: AIFlagKey, value: unknown): Promise<void> {
    if (this.failSet) throw new Error("flag db down");
    this.sets.push({ key, value });
    this.values.set(key, value);
  }

  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    return Object.fromEntries(this.values.entries()) as Record<AIFlagKey, unknown>;
  }
}

function setup(overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
  let nowMs = NOW_MS;
  const flags = new FakeFlags(overrides);
  const counterStore = new InMemoryQuotaCounterStore({ now: () => nowMs });
  const breaker = new AiBreakerService({
    flags,
    counterStore,
    now: () => new Date(nowMs),
  });
  const quota = new QuotaService({
    flags,
    counterStore,
    now: () => new Date(nowMs),
  });
  return {
    flags,
    counterStore,
    breaker,
    quota,
    setNow: (ms: number) => {
      nowMs = ms;
    },
  };
}

describe("AiBreakerService.trip / status (Story 34-8)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("trip sets the flag to the end of the UTC day and the mirror with TTL to day end", async () => {
    const { breaker, flags, counterStore } = setup();

    await breaker.trip(new Date(NOW_MS));

    expect(flags.sets).toEqual([{ key: "ai.breaker.guestCacheOnlyUntil", value: DAY_END }]);
    expect(await counterStore.get("guestbreaker:2026-12-18")).toBe(DAY_END);
    expect(await breaker.status(new Date(NOW_MS))).toEqual({
      active: true,
      until: DAY_END,
    });
  });

  it("trip is idempotent: an already-active breaker performs no second write", async () => {
    const { breaker, flags, counterStore } = setup();

    await breaker.trip(new Date(NOW_MS));
    await breaker.trip(new Date(NOW_MS));
    await breaker.trip(new Date(NOW_MS + 60_000));

    expect(flags.sets).toHaveLength(1);
    expect(await counterStore.get("guestbreaker:2026-12-18")).toBe(DAY_END);
  });

  it("endOfUtcDayForDateKey returns the next UTC midnight and rejects malformed keys", () => {
    expect(endOfUtcDayForDateKey("2026-12-18")).toBe(DAY_END);
    expect(endOfUtcDayForDateKey("2026-12-31")).toBe("2027-01-01T00:00:00.000Z");
    expect(endOfUtcDayForDateKey("not-a-date")).toBeNull();
    expect(endOfUtcDayForDateKey("2026-13-01")).toBeNull();
  });
});

describe("AiBreakerService.onGuestSpend threshold evaluation (Story 34-8)", () => {
  it("does not trip below the cap and trips exactly at the cap", async () => {
    const { breaker, flags } = setup();

    await breaker.onGuestSpend(9_999_999, "2026-12-18");
    expect(flags.sets).toHaveLength(0);

    await breaker.onGuestSpend(10_000_000, "2026-12-18");
    expect(flags.sets).toEqual([{ key: "ai.breaker.guestCacheOnlyUntil", value: DAY_END }]);
  });

  it("reads the threshold flag on every evaluation", async () => {
    const { breaker, flags } = setup({ "ai.cost.guestDailyBreakerUsd": 2 });

    await breaker.onGuestSpend(1_999_999, "2026-12-18");
    expect(flags.sets).toHaveLength(0);

    await breaker.onGuestSpend(2_000_000, "2026-12-18");
    expect(flags.sets).toHaveLength(1);
  });
});

describe("QuotaService.consume under the breaker (Story 34-8)", () => {
  it("denies guest generation (incl. tts) with breaker_cache_only after trip; registered unaffected", async () => {
    const { breaker, quota, quota: service } = setup();
    await breaker.trip(new Date(NOW_MS));

    const guest = await service.consume({ feature: "mnemonics", guestKey: GUEST });
    expect(guest).toMatchObject({
      allowed: false,
      reason: "breaker_cache_only",
      remaining: 0,
    });

    const tts = await service.consume({ feature: "tts", guestKey: GUEST });
    expect(tts).toMatchObject({ allowed: false, reason: "breaker_cache_only" });
    const mapped = toQuotaHttpException(tts);
    expect(mapped.getStatus()).toBe(429);
    expect(mapped.getResponse()).toMatchObject({ code: "AI_CACHE_ONLY" });

    // Registered users and guest-less internal calls are untouched.
    expect((await quota.consume({ feature: "mnemonics", userId: USER })).allowed).toBe(true);
    expect((await quota.consume({ feature: "mnemonics" })).allowed).toBe(true);
  });

  it("resets passively at UTC midnight (next-day guest allowed again)", async () => {
    const { breaker, quota, setNow, counterStore } = setup();
    await breaker.trip(new Date(NOW_MS));
    expect((await quota.consume({ feature: "mnemonics", guestKey: GUEST })).allowed).toBe(false);

    setNow(NEXT_DAY_MS);
    // The mirror key expired with the day (in-memory store clock advanced).
    expect(await counterStore.get("guestbreaker:2026-12-18")).toBeNull();
    const nextDay = await quota.consume({ feature: "mnemonics", guestKey: GUEST });
    expect(nextDay.allowed).toBe(true);
  });

  it("manual kill switch: a far-future flag timestamp keeps guests cache-only regardless of Redis", async () => {
    const { quota } = setup({
      "ai.breaker.guestCacheOnlyUntil": "2030-01-01T00:00:00.000Z",
    });

    const denied = await quota.consume({ feature: "tts", guestKey: GUEST });
    expect(denied).toMatchObject({ allowed: false, reason: "breaker_cache_only" });
  });

  it("DB flag write failed (Redis-only mirror) still leaves the breaker active", async () => {
    const { breaker, flags, quota } = setup();
    flags.failSet = true;

    await breaker.trip(new Date(NOW_MS));

    expect(flags.sets).toHaveLength(0);
    const denied = await quota.consume({ feature: "mnemonics", guestKey: GUEST });
    expect(denied).toMatchObject({ allowed: false, reason: "breaker_cache_only" });
  });

  it("Redis mirror write failed (DB flag only) still leaves the breaker active", async () => {
    const { breaker, flags, quota, counterStore } = setup();
    vi.spyOn(counterStore, "setEx").mockRejectedValue(new Error("redis down"));

    await breaker.trip(new Date(NOW_MS));

    expect(flags.sets).toHaveLength(1);
    const denied = await quota.consume({ feature: "mnemonics", guestKey: GUEST });
    expect(denied).toMatchObject({ allowed: false, reason: "breaker_cache_only" });
  });
});

describe("AICallLogWriter guest-spend hook → breaker trip (Story 34-8)", () => {
  function setupWriter(overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
    const env = setup(overrides);
    const rows: AICallLogInsert[] = [];
    const repository = {
      insert: vi.fn(async (entry: AICallLogInsert) => {
        rows.push(entry);
        return { id: `row-${rows.length}`, createdAt: new Date(NOW_MS).toISOString() };
      }),
    } as unknown as AICallLogRepository;
    const writer = new AICallLogWriter(repository, env.counterStore, {
      now: () => new Date(NOW_MS),
      generateId: () => "generated",
      onGuestSpend: (totalMicros, date) => env.breaker.onGuestSpend(totalMicros, date),
    });
    return { ...env, writer, rows };
  }

  const guestEntry = (costMicros: number): AICallLogEntry => ({
    surface: "tts",
    task: "tts",
    userId: null,
    guestKey: GUEST,
    provider: "google_tts",
    promptId: "tts",
    promptVersion: "v1",
    latencyMs: 10,
    schemaValid: true,
    fallback: false,
    ok: true,
    costMicros,
  });

  it("trips once on crossing the cap and performs no per-call DB write afterwards", async () => {
    const { writer, flags, counterStore } = setupWriter();

    await writer.record(guestEntry(6_000_000));
    expect(flags.sets).toHaveLength(0);
    expect(await counterStore.getString("guestspend:2026-12-18")).toBe("6000000");

    await writer.record(guestEntry(4_000_000));
    expect(flags.sets).toEqual([{ key: "ai.breaker.guestCacheOnlyUntil", value: DAY_END }]);
    expect(await counterStore.getString("guestspend:2026-12-18")).toBe("10000000");

    await writer.record(guestEntry(1_000_000));
    expect(flags.sets).toHaveLength(1);
    expect(await counterStore.getString("guestspend:2026-12-18")).toBe("11000000");
  });

  it("registered calls never increment guestspend and never trip the breaker", async () => {
    const { writer, flags, counterStore } = setupWriter();

    await writer.record({ ...guestEntry(20_000_000), userId: USER, guestKey: null });

    expect(flags.sets).toHaveLength(0);
    expect(await counterStore.getString("guestspend:2026-12-18")).toBeNull();
    expect(await counterStore.hgetall(`aicall:${USER}:2026-12-18`)).toMatchObject({
      calls: "1",
    });
  });
});
