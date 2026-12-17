/**
 * Unit tests for the in-process metrics registry (Epic 33 / Story 33-2, D12):
 * counters (total, status class, method), latency histogram percentiles,
 * rolling 1-minute / 5-minute windows, cache hit-rate (incl. null), reset and
 * the `GET /api/v1/metrics` snapshot shape.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  ERROR_WINDOW_SECONDS,
  LATENCY_BUCKETS_MS,
  REQUEST_WINDOW_SECONDS,
  WINDOW_BUCKET_COUNT,
  metricsRegistry,
  getRequestWindowStats,
  recordCacheHit,
  recordCacheMiss,
  recordRequest,
  reset,
  snapshot,
} from "../metrics-registry.js";

describe("metrics-registry (Story 33-2)", () => {
  beforeEach(() => {
    reset();
  });

  afterEach(() => {
    vi.useRealTimers();
    reset();
  });

  it("exports the seam-contract bucket list and window constants", () => {
    expect([...LATENCY_BUCKETS_MS]).toEqual([
      5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000,
    ]);
    expect(REQUEST_WINDOW_SECONDS).toBe(60);
    expect(ERROR_WINDOW_SECONDS).toBe(300);
    expect(WINDOW_BUCKET_COUNT).toBe(15);
    // The module-singleton facade shares the named functions' state.
    expect(metricsRegistry.recordRequest).toBe(recordRequest);
    expect(metricsRegistry.snapshot).toBe(snapshot);
    expect(metricsRegistry.reset).toBe(reset);
    expect(metricsRegistry.getRequestWindowStats).toBe(getRequestWindowStats);
  });

  it("returns the exact snapshot shape with zeroed state", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T12:00:00.000Z"));

    const snap = snapshot();

    expect(Object.keys(snap)).toEqual([
      "timestamp",
      "uptimeSeconds",
      "requests",
      "latencyMs",
      "cache",
    ]);
    expect(snap.timestamp).toBe("2026-12-17T12:00:00.000Z");
    expect(typeof snap.uptimeSeconds).toBe("number");
    expect(snap.requests).toEqual({
      total: 0,
      windowSeconds: 60,
      ratePerMinute: 0,
      errorRate: 0,
      errorWindowSeconds: 300,
      byStatusClass: { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 },
      byMethod: {},
    });
    expect(snap.latencyMs).toEqual({ count: 0, p50: 0, p95: 0, p99: 0, max: 0 });
    expect(snap.cache).toEqual({
      redis: { hits: 0, misses: 0, total: 0, hitRate: null },
    });
  });

  it("counts requests by status class and method (methods upper-cased)", () => {
    recordRequest({ method: "GET", status: 200, durationMs: 4 });
    recordRequest({ method: "get", status: 201, durationMs: 6 });
    recordRequest({ method: "POST", status: 302, durationMs: 12 });
    recordRequest({ method: "PUT", status: 404, durationMs: 30 });
    recordRequest({ method: "DELETE", status: 429, durationMs: 60 });
    recordRequest({ method: "POST", status: 500, durationMs: 150 });
    recordRequest({ method: "GET", status: 503, durationMs: 300 });

    const snap = snapshot();
    expect(snap.requests.total).toBe(7);
    expect(snap.requests.byStatusClass).toEqual({
      "2xx": 2,
      "3xx": 1,
      "4xx": 2,
      "5xx": 2,
    });
    expect(snap.requests.byMethod).toEqual({ GET: 3, POST: 2, PUT: 1, DELETE: 1 });
    expect(snap.latencyMs.count).toBe(7);
    expect(snap.latencyMs.max).toBe(300);
  });

  it("ignores non-HTTP statuses in status-class counters but still counts the request", () => {
    recordRequest({ method: "GET", status: 0, durationMs: 1 });
    recordRequest({ method: "GET", status: 199, durationMs: 1 });

    const snap = snapshot();
    expect(snap.requests.total).toBe(2);
    expect(snap.requests.byStatusClass).toEqual({
      "2xx": 0,
      "3xx": 0,
      "4xx": 0,
      "5xx": 0,
    });
    expect(snap.latencyMs.count).toBe(2);
  });

  it("approximates p50/p95/p99 from the latency buckets and tracks max", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T12:00:00.000Z"));

    // 50 samples <= 5ms, 30 in (10, 25], 15 in (50, 100], 5 in (250, 500].
    for (let i = 0; i < 50; i++) recordRequest({ method: "GET", status: 200, durationMs: 3 });
    for (let i = 0; i < 30; i++) recordRequest({ method: "GET", status: 200, durationMs: 20 });
    for (let i = 0; i < 15; i++) recordRequest({ method: "GET", status: 200, durationMs: 80 });
    for (let i = 0; i < 5; i++) recordRequest({ method: "GET", status: 200, durationMs: 450 });

    const snap = snapshot();
    expect(snap.latencyMs).toEqual({
      count: 100,
      p50: 5,
      p95: 100,
      p99: 450,
      max: 450,
    });
  });

  it("returns the exact sample for a single request and clamps to observed max", () => {
    recordRequest({ method: "GET", status: 200, durationMs: 20 });

    expect(snapshot().latencyMs).toEqual({ count: 1, p50: 20, p95: 20, p99: 20, max: 20 });
  });

  it("handles the +Inf overflow bucket without exceeding max", () => {
    recordRequest({ method: "GET", status: 200, durationMs: 12000 });
    recordRequest({ method: "GET", status: 200, durationMs: 20000 });

    const snap = snapshot();
    expect(snap.latencyMs.count).toBe(2);
    expect(snap.latencyMs.max).toBe(20000);
    expect(snap.latencyMs.p50).toBe(20000);
    expect(snap.latencyMs.p95).toBe(20000);
    expect(snap.latencyMs.p99).toBe(20000);
  });

  it("sanitizes invalid durations (negative / NaN) to zero", () => {
    recordRequest({ method: "GET", status: 200, durationMs: Number.NaN });
    recordRequest({ method: "GET", status: 200, durationMs: -5 });

    const snap = snapshot();
    expect(snap.latencyMs).toEqual({ count: 2, p50: 0, p95: 0, p99: 0, max: 0 });
    expect(Number.isNaN(snap.latencyMs.max)).toBe(false);
  });

  it("tracks the rolling one-minute rate and five-minute error rate in the ring buffer", () => {
    vi.useFakeTimers();

    // 12:00 — 3 requests, 1 of them a 5xx.
    vi.setSystemTime(new Date("2026-12-17T12:00:10.000Z"));
    recordRequest({ method: "GET", status: 200, durationMs: 5 });
    recordRequest({ method: "GET", status: 200, durationMs: 5 });
    recordRequest({ method: "GET", status: 500, durationMs: 5 });

    let snap = snapshot();
    expect(snap.requests.total).toBe(3);
    expect(snap.requests.ratePerMinute).toBe(3);
    expect(snap.requests.errorRate).toBeCloseTo(1 / 3);

    // 12:01 — 2 more requests, 1 of them a 5xx. 5xx window now spans 12:00 + 12:01.
    vi.setSystemTime(new Date("2026-12-17T12:01:10.000Z"));
    recordRequest({ method: "POST", status: 503, durationMs: 5 });
    recordRequest({ method: "POST", status: 201, durationMs: 5 });

    snap = snapshot();
    expect(snap.requests.total).toBe(5);
    expect(snap.requests.ratePerMinute).toBe(2);
    expect(snap.requests.errorRate).toBeCloseTo(2 / 5);

    // 12:05 — no new requests; 12:00 has fallen out of the 5-minute error window.
    vi.setSystemTime(new Date("2026-12-17T12:05:10.000Z"));
    snap = snapshot();
    expect(snap.requests.ratePerMinute).toBe(0);
    expect(snap.requests.errorRate).toBeCloseTo(1 / 2);
    expect(snap.requests.total).toBe(5);

    // 12:15 — same ring slot as 12:00 (15-minute ring); the stale bucket is overwritten.
    vi.setSystemTime(new Date("2026-12-17T12:15:10.000Z"));
    recordRequest({ method: "GET", status: 200, durationMs: 5 });
    snap = snapshot();
    expect(snap.requests.total).toBe(6);
    expect(snap.requests.ratePerMinute).toBe(1);
    expect(snap.requests.errorRate).toBe(0);

    // 12:16 — 12:15 bucket stays in the 5-minute error window.
    vi.setSystemTime(new Date("2026-12-17T12:16:10.000Z"));
    snap = snapshot();
    expect(snap.requests.ratePerMinute).toBe(0);
    expect(snap.requests.errorRate).toBe(0);
    expect(snap.requests.total).toBe(6);
  });

  it("getRequestWindowStats aggregates the configured window (Story 33-5)", () => {
    vi.useFakeTimers();

    vi.setSystemTime(new Date("2026-12-17T12:00:10.000Z"));
    recordRequest({ method: "GET", status: 500, durationMs: 5 });
    recordRequest({ method: "GET", status: 200, durationMs: 5 });

    vi.setSystemTime(new Date("2026-12-17T12:01:10.000Z"));
    recordRequest({ method: "GET", status: 503, durationMs: 5 });
    recordRequest({ method: "GET", status: 200, durationMs: 5 });
    recordRequest({ method: "GET", status: 200, durationMs: 5 });

    vi.setSystemTime(new Date("2026-12-17T12:02:10.000Z"));

    // 300 s window matches the snapshot's 5-bucket error window.
    expect(getRequestWindowStats(300)).toEqual({
      total: 5,
      errors5xx: 2,
    });
    // 60 s window covers only the current (12:02) minute — empty here.
    expect(getRequestWindowStats(60)).toEqual({ total: 0, errors5xx: 0 });
    // 120 s covers 12:01 + 12:02.
    expect(getRequestWindowStats(120)).toEqual({ total: 3, errors5xx: 1 });

    // 12:03 with a request at 12:00 falls out of the 120 s window.
    vi.setSystemTime(new Date("2026-12-17T12:03:10.000Z"));
    recordRequest({ method: "GET", status: 500, durationMs: 5 });
    expect(getRequestWindowStats(120)).toEqual({ total: 1, errors5xx: 1 });
    // A window wider than the 15-bucket ring is clamped to the ring.
    expect(getRequestWindowStats(3600)).toEqual({ total: 6, errors5xx: 3 });
    // Non-finite input falls back to the default 300 s bucket count (5 buckets).
    expect(getRequestWindowStats(Number.NaN)).toEqual({ total: 6, errors5xx: 3 });
  });

  it("computes cache totals and hitRate, null when there are no samples", () => {
    expect(snapshot().cache.redis).toEqual({ hits: 0, misses: 0, total: 0, hitRate: null });

    recordCacheHit();
    recordCacheHit();
    recordCacheHit();
    recordCacheMiss();

    const snap = snapshot();
    expect(snap.cache.redis).toEqual({ hits: 3, misses: 1, total: 4, hitRate: 0.75 });
    // Cache counters never affect request totals.
    expect(snap.requests.total).toBe(0);
  });

  it("resets all recorded state", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T12:00:10.000Z"));

    recordRequest({ method: "POST", status: 500, durationMs: 120 });
    recordCacheHit();
    recordCacheMiss();

    reset();

    const snap = snapshot();
    expect(snap.requests).toEqual({
      total: 0,
      windowSeconds: 60,
      ratePerMinute: 0,
      errorRate: 0,
      errorWindowSeconds: 300,
      byStatusClass: { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 },
      byMethod: {},
    });
    expect(snap.latencyMs).toEqual({ count: 0, p50: 0, p95: 0, p99: 0, max: 0 });
    expect(snap.cache.redis).toEqual({ hits: 0, misses: 0, total: 0, hitRate: null });
  });

  it("snapshot() is side-effect free", () => {
    recordRequest({ method: "GET", status: 200, durationMs: 10 });

    const first = snapshot();
    const second = snapshot();

    expect(second.requests).toEqual(first.requests);
    expect(second.latencyMs).toEqual(first.latencyMs);
    expect(second.cache).toEqual(first.cache);
  });
});
