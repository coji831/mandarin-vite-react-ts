/**
 * @file apps/backend/tests/integration/ai/quota-counter-atomicity.test.ts
 * @description Integration test for atomic guest quota consumption (Epic 34 /
 *   Story 34-5): parallel consumes never exceed the cap.
 *
 *   - The in-memory store test always runs (single-threaded atomic check).
 *   - The Redis Lua test runs only when `REDIS_URL` is configured (skipped
 *     otherwise via `describe.skipIf`).
 */
import { describe, it, expect, afterAll } from "vitest";
import Redis from "ioredis";
import { redisConfig } from "../../../src/shared/config/index.js";
import {
  InMemoryQuotaCounterStore,
  RedisQuotaCounterStore,
} from "../../../src/modules/ai/services/quota-counter.store.js";

const CAP = 5;
const PARALLEL = 25;
const RESET_AT = Math.floor(Date.UTC(2026, 11, 19, 1, 0, 0, 0) / 1000);

describe("InMemoryQuotaCounterStore atomicity (Story 34-5)", () => {
  it("never exceeds the cap under parallel guestConsume calls", async () => {
    const store = new InMemoryQuotaCounterStore();
    const key = "guestquota:2026-12-18:parallel-memory";

    const results = await Promise.all(
      Array.from({ length: PARALLEL }, () =>
        store.guestConsume(key, [{ field: "ai.total", cap: CAP }], RESET_AT),
      ),
    );

    expect(results.filter((r) => r.allowed)).toHaveLength(CAP);
    expect((await store.hgetall(key))["ai.total"]).toBe(String(CAP));
  });
});

const hasRedis = Boolean(process.env.REDIS_URL);
let redis: Redis | null = null;

describe.skipIf(!hasRedis)("RedisQuotaCounterStore Lua atomicity (Story 34-5)", () => {
  afterAll(async () => {
    if (redis !== null) {
      await redis.quit();
      redis = null;
    }
  });

  it("never exceeds the cap under parallel Lua check-and-increment calls", async () => {
    redis = new Redis(redisConfig);
    const store = new RedisQuotaCounterStore(redis);
    const key = `guestquota:integration:${Date.now()}`;

    try {
      const results = await Promise.all(
        Array.from({ length: PARALLEL }, () =>
          store.guestConsume(key, [{ field: "ai.total", cap: CAP }], RESET_AT),
        ),
      );

      expect(results.filter((r) => r.allowed)).toHaveLength(CAP);
      expect((await store.hgetall(key))["ai.total"]).toBe(String(CAP));
    } finally {
      await redis.del(key);
    }
  });
});
