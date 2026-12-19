/**
 * @file apps/backend/src/modules/ai/__tests__/quota-counter.store.test.ts
 * @description Unit tests for the module-local `QuotaCounterStore` (Epic 34 /
 *   Story 34-3): the in-memory fallback (atomic cap, expiry, hash/string ops)
 *   and the Redis store with a fake ioredis client (Lua args, EXPIREAT, reply
 *   parsing, degrade-to-memory on Redis error).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { warn } = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn,
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import type { Redis } from "ioredis";
import {
  GUEST_CONSUME_LUA,
  InMemoryQuotaCounterStore,
  RedisQuotaCounterStore,
  createQuotaCounterStore,
} from "../services/quota-counter.store.js";

const RESET_AT = Math.floor(Date.UTC(2026, 11, 19, 1, 0, 0, 0) / 1000);

describe("InMemoryQuotaCounterStore (Story 34-3)", () => {
  // Pinned before RESET_AT so expiry against the real clock cannot pass it mid-test.
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("atomically consumes the shared bucket and per-feature sub-cap", async () => {
    const store = new InMemoryQuotaCounterStore();
    const key = "guestquota:2026-12-18:abc123";
    const meters = [
      { field: "ai.total", cap: 5 },
      { field: "ai.passage", cap: 1 },
    ];

    const first = await store.guestConsume(key, meters, RESET_AT);
    expect(first.allowed).toBe(true);
    expect(first.exceededField).toBeNull();
    expect(first.values).toEqual({ "ai.total": 1, "ai.passage": 1 });
    expect(first.remaining).toEqual({ "ai.total": 4, "ai.passage": 0 });

    // 2nd passage denied (sub-cap) without incrementing either field.
    const second = await store.guestConsume(key, meters, RESET_AT);
    expect(second.allowed).toBe(false);
    expect(second.exceededField).toBe("ai.passage");
    expect(second.values).toEqual({ "ai.total": 1, "ai.passage": 1 });
    expect(second.remaining).toEqual({ "ai.total": 4, "ai.passage": 0 });

    // A different feature still has bucket room.
    const mnemonic = await store.guestConsume(
      key,
      [
        { field: "ai.total", cap: 5 },
        { field: "ai.mnemonics", cap: 5 },
      ],
      RESET_AT,
    );
    expect(mnemonic.allowed).toBe(true);
    expect(mnemonic.values["ai.total"]).toBe(2);
  });

  it("denies units > 1 exceeding the cap without incrementing", async () => {
    const store = new InMemoryQuotaCounterStore();
    const key = "guestquota:2026-12-18:abc123";
    const meters = [{ field: "ai.total", cap: 5 }];
    await store.guestConsume(key, [{ field: "ai.total", cap: 5, amount: 3 }], RESET_AT);

    const denied = await store.guestConsume(
      key,
      [{ field: "ai.total", cap: 5, amount: 3 }],
      RESET_AT,
    );
    expect(denied.allowed).toBe(false);
    expect(denied.values["ai.total"]).toBe(3);

    const raw = await store.hgetall(key);
    expect(raw["ai.total"]).toBe("3");
  });

  it("expires keys at the reset epoch (passive UTC-midnight rollover)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
    const store = new InMemoryQuotaCounterStore();
    const key = "guestquota:2026-12-18:abc123";

    await store.guestConsume(key, [{ field: "ai.total", cap: 5 }], RESET_AT);
    expect((await store.hgetall(key))["ai.total"]).toBe("1");

    vi.setSystemTime(new Date(RESET_AT * 1000 + 1000));
    expect(await store.hgetall(key)).toEqual({});
  });

  it("supports hash, string, setNxEx and get operations", async () => {
    const store = new InMemoryQuotaCounterStore();

    expect(await store.incrementHash("aicall:u:2026-12-18", "inputTokens", 10, RESET_AT)).toBe(10);
    expect(await store.incrementHash("aicall:u:2026-12-18", "inputTokens", 5, RESET_AT)).toBe(15);
    expect(await store.incrementHash("aicall:u:2026-12-18", "calls", 1, RESET_AT)).toBe(1);
    expect(await store.hgetall("aicall:u:2026-12-18")).toEqual({
      inputTokens: "15",
      calls: "1",
    });

    await store.setHashField("guestquota:2026-12-18:k", "conv.sessionId", "sess-1", RESET_AT);
    expect((await store.hgetall("guestquota:2026-12-18:k"))["conv.sessionId"]).toBe("sess-1");

    expect(await store.incrementString("guestspend:2026-12-18", 250, RESET_AT)).toBe(250);
    expect(await store.incrementString("guestspend:2026-12-18", 500, RESET_AT)).toBe(750);
    expect(await store.getString("guestspend:2026-12-18")).toBe("750");

    expect(await store.setNxEx("quota:charge:user:u:key-1", '{"ok":true}', 86_400)).toBe(true);
    expect(await store.setNxEx("quota:charge:user:u:key-1", '{"ok":false}', 86_400)).toBe(false);
    expect(await store.get("quota:charge:user:u:key-1")).toBe('{"ok":true}');

    await store.setEx("quota:charge:user:u:key-1", '{"ok":false}', 86_400);
    expect(await store.get("quota:charge:user:u:key-1")).toBe('{"ok":false}');
    expect(await store.get("missing")).toBeNull();
  });

  it("setNxEx expires the memo after its TTL", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T00:00:00.000Z"));
    const store = new InMemoryQuotaCounterStore();

    expect(await store.setNxEx("memo", "v", 10)).toBe(true);
    vi.advanceTimersByTime(10_001);
    expect(await store.get("memo")).toBeNull();
    expect(await store.setNxEx("memo", "v2", 10)).toBe(true);
  });
});

describe("RedisQuotaCounterStore (Story 34-3)", () => {
  let fakeRedis: {
    eval: ReturnType<typeof vi.fn>;
    hgetall: ReturnType<typeof vi.fn>;
    hincrby: ReturnType<typeof vi.fn>;
    expireat: ReturnType<typeof vi.fn>;
    hset: ReturnType<typeof vi.fn>;
    incrby: ReturnType<typeof vi.fn>;
    get: ReturnType<typeof vi.fn>;
    set: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    fakeRedis = {
      eval: vi.fn(),
      hgetall: vi.fn(),
      hincrby: vi.fn(),
      expireat: vi.fn(),
      hset: vi.fn(),
      incrby: vi.fn(),
      get: vi.fn(),
      set: vi.fn(),
    };
    warn.mockReset();
  });

  function store(): RedisQuotaCounterStore {
    return new RedisQuotaCounterStore(fakeRedis as unknown as Redis);
  }

  it("guestConsume passes the Lua script, key, reset epoch and meter triples", async () => {
    fakeRedis.eval.mockResolvedValue([
      1,
      "",
      [
        ["ai.total", 1, 4],
        ["ai.passage", 1, 0],
      ],
    ]);

    const result = await store().guestConsume(
      "guestquota:2026-12-18:abc",
      [
        { field: "ai.total", cap: 5, amount: 1 },
        { field: "ai.passage", cap: 1 },
      ],
      RESET_AT,
    );

    expect(fakeRedis.eval).toHaveBeenCalledWith(
      GUEST_CONSUME_LUA,
      1,
      "guestquota:2026-12-18:abc",
      String(RESET_AT),
      "2",
      "ai.total",
      "5",
      "1",
      "ai.passage",
      "1",
      "1",
    );
    expect(result).toEqual({
      allowed: true,
      exceededField: null,
      values: { "ai.total": 1, "ai.passage": 1 },
      remaining: { "ai.total": 4, "ai.passage": 0 },
    });
  });

  it("guestConsume parses a denied Lua reply", async () => {
    fakeRedis.eval.mockResolvedValue([
      0,
      "ai.passage",
      [
        ["ai.total", 1, 4],
        ["ai.passage", 1, 0],
      ],
    ]);

    const result = await store().guestConsume(
      "guestquota:2026-12-18:abc",
      [
        { field: "ai.total", cap: 5 },
        { field: "ai.passage", cap: 1 },
      ],
      RESET_AT,
    );

    expect(result.allowed).toBe(false);
    expect(result.exceededField).toBe("ai.passage");
    expect(result.values).toEqual({ "ai.total": 1, "ai.passage": 1 });
  });

  it("incrementHash runs HINCRBY + EXPIREAT with the reset epoch", async () => {
    fakeRedis.hincrby.mockResolvedValue(120);
    fakeRedis.expireat.mockResolvedValue(1);

    const next = await store().incrementHash(
      "aicall:user-1:2026-12-18",
      "inputTokens",
      120,
      RESET_AT,
    );

    expect(next).toBe(120);
    expect(fakeRedis.hincrby).toHaveBeenCalledWith("aicall:user-1:2026-12-18", "inputTokens", 120);
    expect(fakeRedis.expireat).toHaveBeenCalledWith("aicall:user-1:2026-12-18", RESET_AT);
  });

  it("incrementString runs INCRBY + EXPIREAT with the reset epoch", async () => {
    fakeRedis.incrby.mockResolvedValue(750);
    fakeRedis.expireat.mockResolvedValue(1);

    const next = await store().incrementString("guestspend:2026-12-18", 500, RESET_AT);

    expect(next).toBe(750);
    expect(fakeRedis.incrby).toHaveBeenCalledWith("guestspend:2026-12-18", 500);
    expect(fakeRedis.expireat).toHaveBeenCalledWith("guestspend:2026-12-18", RESET_AT);
  });

  it("setHashField sets the field and expiry; get/hgetall read through", async () => {
    fakeRedis.hset.mockResolvedValue(1);
    fakeRedis.expireat.mockResolvedValue(1);
    fakeRedis.get.mockResolvedValue("memo-value");
    fakeRedis.hgetall.mockResolvedValue({ "ai.total": "2" });

    const redisStore = store();
    await redisStore.setHashField("guestquota:2026-12-18:k", "conv.sessionId", "s-1", RESET_AT);
    expect(fakeRedis.hset).toHaveBeenCalledWith("guestquota:2026-12-18:k", "conv.sessionId", "s-1");
    expect(fakeRedis.expireat).toHaveBeenCalledWith("guestquota:2026-12-18:k", RESET_AT);
    expect(await redisStore.get("memo")).toBe("memo-value");
    expect(await redisStore.getString("memo")).toBe("memo-value");
    expect(await redisStore.hgetall("guestquota:2026-12-18:k")).toEqual({ "ai.total": "2" });
  });

  it("setNxEx uses SET key value EX ttl NX and maps OK to true", async () => {
    fakeRedis.set.mockResolvedValueOnce("OK").mockResolvedValueOnce(null);
    const redisStore = store();

    await expect(redisStore.setNxEx("k", "v", 100)).resolves.toBe(true);
    await expect(redisStore.setNxEx("k", "v", 100)).resolves.toBe(false);
    expect(fakeRedis.set).toHaveBeenCalledWith("k", "v", "EX", 100, "NX");
  });

  it("setEx overwrites the memo with an EX ttl", async () => {
    fakeRedis.set.mockResolvedValue("OK");
    const redisStore = store();

    await redisStore.setEx("quota:charge:guest:g:req-1", '{"ok":true}', 86_400);

    expect(fakeRedis.set).toHaveBeenCalledWith(
      "quota:charge:guest:g:req-1",
      '{"ok":true}',
      "EX",
      86_400,
    );
  });

  it("degrades to the in-memory fallback when Redis errors", async () => {
    fakeRedis.eval.mockRejectedValue(new Error("redis down"));
    fakeRedis.hincrby.mockRejectedValue(new Error("redis down"));
    fakeRedis.expireat.mockRejectedValue(new Error("redis down"));
    const redisStore = new RedisQuotaCounterStore(
      fakeRedis as unknown as Redis,
      new InMemoryQuotaCounterStore(),
    );

    const consume = await redisStore.guestConsume(
      "guestquota:2026-12-18:abc",
      [{ field: "ai.total", cap: 5 }],
      RESET_AT,
    );
    expect(consume.allowed).toBe(true);

    const next = await redisStore.incrementHash("aicall:u:2026-12-18", "calls", 1, RESET_AT);
    expect(next).toBe(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("createQuotaCounterStore returns memory when Redis is null, Redis otherwise", () => {
    expect(createQuotaCounterStore(null)).toBeInstanceOf(InMemoryQuotaCounterStore);
    expect(createQuotaCounterStore(fakeRedis as unknown as Redis)).toBeInstanceOf(
      RedisQuotaCounterStore,
    );
  });
});
