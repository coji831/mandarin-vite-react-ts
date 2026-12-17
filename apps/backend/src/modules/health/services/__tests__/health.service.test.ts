/**
 * Unit tests for `HealthService` (Epic 33 / Story 33-3, D9–D10).
 *
 * Redis, Prisma and GCS are mocked (no real connections): covers each check's
 * ok/fail result, the null-Redis-client cache-disabled case, GCS `false` =
 * reachable, the 2 s timeout race (fake timers) and parallel execution.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  HealthService,
  HEALTH_CHECK_TIMEOUT_MS,
  TTS_CACHE_PROBE_PATH,
  type RedisHealthClient,
  type PrismaHealthClient,
  type GcsHealthClient,
} from "../health.service.js";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createDeps() {
  const redisPing = vi.fn<() => Promise<unknown>>(async () => "PONG");
  const getClient = vi.fn<() => { ping(): Promise<unknown> } | null>(() => ({
    ping: redisPing,
  }));
  const queryRaw = vi.fn();
  const fileExists = vi.fn<(filePath: string, bucket?: string) => Promise<boolean>>(
    async () => true,
  );

  const redisClient: RedisHealthClient = { getClient };
  const prisma: PrismaHealthClient = { $queryRaw: queryRaw as never };
  const gcsClient: GcsHealthClient = { fileExists };

  return { redisPing, getClient, queryRaw, fileExists, redisClient, prisma, gcsClient };
}

describe("HealthService (Story 33-3)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T00:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("checkRedis returns ok with latency when ping resolves", async () => {
    const deps = createDeps();
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const result = await service.checkRedis();

    expect(result).toEqual({ ok: true, latencyMs: 0 });
    expect(deps.redisPing).toHaveBeenCalledTimes(1);
  });

  it("checkRedis returns ok when the Redis client is null (cache-disabled)", async () => {
    const deps = createDeps();
    deps.getClient.mockReturnValue(null);
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const result = await service.checkRedis();

    expect(result.ok).toBe(true);
    expect(deps.redisPing).not.toHaveBeenCalled();
  });

  it("checkRedis returns not ok when ping rejects", async () => {
    const deps = createDeps();
    deps.redisPing.mockRejectedValue(new Error("no redis"));
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const result = await service.checkRedis();

    expect(result.ok).toBe(false);
    expect(typeof result.latencyMs).toBe("number");
  });

  it("checkDatabase runs SELECT 1 via $queryRaw and returns ok", async () => {
    const deps = createDeps();
    deps.queryRaw.mockResolvedValue([{ "?column?": 1 }]);
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const result = await service.checkDatabase();

    expect(result.ok).toBe(true);
    expect(deps.queryRaw).toHaveBeenCalledTimes(1);
    const [strings] = deps.queryRaw.mock.calls[0] as unknown as [TemplateStringsArray];
    expect(strings.join("")).toBe("SELECT 1");
  });

  it("checkDatabase returns not ok when $queryRaw rejects", async () => {
    const deps = createDeps();
    deps.queryRaw.mockRejectedValue(new Error("db down"));
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const result = await service.checkDatabase();

    expect(result.ok).toBe(false);
  });

  it("checkTtsCache probes the GCS TTS-cache path and treats false as reachable", async () => {
    const deps = createDeps();
    deps.fileExists.mockResolvedValue(false);
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const result = await service.checkTtsCache();

    expect(result.ok).toBe(true);
    expect(deps.fileExists).toHaveBeenCalledWith(TTS_CACHE_PROBE_PATH);
    expect(TTS_CACHE_PROBE_PATH).toBe("audio/.health-probe");
  });

  it("checkTtsCache returns not ok when fileExists rejects", async () => {
    const deps = createDeps();
    deps.fileExists.mockRejectedValue(new Error("gcs down"));
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const result = await service.checkTtsCache();

    expect(result.ok).toBe(false);
  });

  it("times out a hung Redis ping at 2 s and clears its timer", async () => {
    const deps = createDeps();
    const hung = deferred<unknown>();
    deps.redisPing.mockReturnValue(hung.promise);
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const promise = service.checkRedis();
    await vi.advanceTimersByTimeAsync(HEALTH_CHECK_TIMEOUT_MS);
    const result = await promise;

    expect(result).toEqual({ ok: false, latencyMs: HEALTH_CHECK_TIMEOUT_MS });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("times out a hung database SELECT 1 at 2 s", async () => {
    const deps = createDeps();
    const hung = deferred<unknown>();
    deps.queryRaw.mockReturnValue(hung.promise);
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const promise = service.checkDatabase();
    await vi.advanceTimersByTimeAsync(HEALTH_CHECK_TIMEOUT_MS);
    const result = await promise;

    expect(result).toEqual({ ok: false, latencyMs: HEALTH_CHECK_TIMEOUT_MS });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("times out a hung GCS probe at 2 s", async () => {
    const deps = createDeps();
    const hung = deferred<boolean>();
    deps.fileExists.mockReturnValue(hung.promise);
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const promise = service.checkTtsCache();
    await vi.advanceTimersByTimeAsync(HEALTH_CHECK_TIMEOUT_MS);
    const result = await promise;

    expect(result).toEqual({ ok: false, latencyMs: HEALTH_CHECK_TIMEOUT_MS });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("checkReadiness runs all three checks in parallel and reports ok only when all pass", async () => {
    const deps = createDeps();
    const ping = deferred<unknown>();
    const query = deferred<unknown>();
    const exists = deferred<boolean>();
    deps.redisPing.mockReturnValue(ping.promise);
    deps.queryRaw.mockReturnValue(query.promise);
    deps.fileExists.mockReturnValue(exists.promise);
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const promise = service.checkReadiness();

    // All three started before any resolves (parallel).
    expect(deps.redisPing).toHaveBeenCalledTimes(1);
    expect(deps.queryRaw).toHaveBeenCalledTimes(1);
    expect(deps.fileExists).toHaveBeenCalledTimes(1);

    ping.resolve("PONG");
    query.resolve([{ "?column?": 1 }]);
    exists.resolve(true);

    const result = await promise;
    expect(result.ok).toBe(true);
    expect(result.checks).toEqual({
      redis: { ok: true, latencyMs: 0 },
      database: { ok: true, latencyMs: 0 },
      ttsCache: { ok: true, latencyMs: 0 },
    });
  });

  it("checkReadiness is not ok when one dependency fails (others still reported)", async () => {
    const deps = createDeps();
    deps.queryRaw.mockRejectedValue(new Error("db down"));
    const service = new HealthService(deps.redisClient, deps.prisma, deps.gcsClient);

    const result = await service.checkReadiness();

    expect(result.ok).toBe(false);
    expect(result.checks.redis.ok).toBe(true);
    expect(result.checks.database.ok).toBe(false);
    expect(result.checks.ttsCache.ok).toBe(true);
  });
});
