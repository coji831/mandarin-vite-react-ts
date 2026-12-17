/**
 * Unit tests for `CacheService.get` Redis hit/miss wiring (Epic 33 / Story
 * 33-4, decision D13): a non-null value logs `cacheHit` and records a hit, a
 * null value logs `cacheMiss` (previously missing) and records a miss; a
 * no-op service (no client) and Redis errors record nothing; the registry
 * hit-rate is hits/total and null when there are no samples.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const { mockLogger } = vi.hoisted(() => ({
  mockLogger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    cacheHit: vi.fn(),
    cacheMiss: vi.fn(),
  },
}));

vi.mock("../../../utils/logger.js", () => ({
  createLogger: vi.fn(() => mockLogger),
}));

import { CacheService } from "../CacheService.js";
import { metricsRegistry } from "../../../observability/metrics-registry.js";

function makeRedis(getImpl?: (key: string) => Promise<string | null>) {
  return { get: vi.fn(getImpl ?? (async () => null)) };
}

describe("CacheService.get Redis hit/miss counters (Story 33-4)", () => {
  beforeEach(() => {
    metricsRegistry.reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    metricsRegistry.reset();
  });

  it("logs cacheHit and records a hit on a non-null value", async () => {
    const redis = makeRedis(async () => "cached-value");
    const cache = new CacheService(redis as never);

    const value = await cache.get("key:hit");

    expect(value).toBe("cached-value");
    expect(redis.get).toHaveBeenCalledWith("key:hit");
    expect(mockLogger.cacheHit).toHaveBeenCalledWith("key:hit");
    expect(mockLogger.cacheMiss).not.toHaveBeenCalled();
    expect(metricsRegistry.snapshot().cache.redis).toEqual({
      hits: 1,
      misses: 0,
      total: 1,
      hitRate: 1,
    });
  });

  it("logs cacheMiss and records a miss on a null value", async () => {
    const redis = makeRedis(async () => null);
    const cache = new CacheService(redis as never);

    const value = await cache.get("key:miss");

    expect(value).toBeNull();
    expect(mockLogger.cacheMiss).toHaveBeenCalledWith("key:miss");
    expect(mockLogger.cacheHit).not.toHaveBeenCalled();
    expect(metricsRegistry.snapshot().cache.redis).toEqual({
      hits: 0,
      misses: 1,
      total: 1,
      hitRate: 0,
    });
  });

  it("computes the hit rate across hits and misses (3 hits + 1 miss -> 0.75)", async () => {
    const values = ["a", "b", null, "c"];
    const redis = { get: vi.fn(async () => values.shift() ?? null) };
    const cache = new CacheService(redis as never);

    for (const key of ["k1", "k2", "k3", "k4"]) {
      await cache.get(key);
    }

    expect(mockLogger.cacheHit).toHaveBeenCalledTimes(3);
    expect(mockLogger.cacheMiss).toHaveBeenCalledTimes(1);
    expect(metricsRegistry.snapshot().cache.redis).toEqual({
      hits: 3,
      misses: 1,
      total: 4,
      hitRate: 0.75,
    });
  });

  it("has hitRate null when no Redis gets have been recorded", async () => {
    expect(metricsRegistry.snapshot().cache.redis).toEqual({
      hits: 0,
      misses: 0,
      total: 0,
      hitRate: null,
    });

    const cache = new CacheService(null);
    await cache.get("key:noop");

    expect(mockLogger.cacheHit).not.toHaveBeenCalled();
    expect(mockLogger.cacheMiss).not.toHaveBeenCalled();
    expect(metricsRegistry.snapshot().cache.redis).toEqual({
      hits: 0,
      misses: 0,
      total: 0,
      hitRate: null,
    });
  });

  it("records nothing and logs the error when Redis get throws", async () => {
    const boom = new Error("redis down");
    const redis = makeRedis(async () => {
      throw boom;
    });
    const cache = new CacheService(redis as never);

    const value = await cache.get("key:error");

    expect(value).toBeNull();
    expect(mockLogger.error).toHaveBeenCalledWith("GET error for key key:error", boom);
    expect(mockLogger.cacheHit).not.toHaveBeenCalled();
    expect(mockLogger.cacheMiss).not.toHaveBeenCalled();
    expect(metricsRegistry.snapshot().cache.redis).toEqual({
      hits: 0,
      misses: 0,
      total: 0,
      hitRate: null,
    });
  });
});
