/**
 * @file apps/backend/src/shared/observability/metrics-registry.ts
 * @description Zero-dependency in-process metrics registry
 * (Epic 33 / Story 33-2, decision D12).
 *
 * A module singleton (not DI) so the access-log middleware — and, in Story
 * 33-4, `CacheService` — can import it without constructor changes. State is
 * in-process only and resets on restart; no vendor library (`prom-client`
 * rejected, D12) and no Prometheus text format in v1.
 *
 * Fixed-size O(1) state:
 *   - request total, by status class (`2xx/3xx/4xx/5xx`) and by HTTP method
 *   - latency histogram over `LATENCY_BUCKETS_MS` plus the `+Inf` overflow
 *     bucket (count, sum, max; p50/p95/p99 approximated by linear
 *     interpolation inside the containing bucket, clamped to the observed max)
 *   - a 15-slot one-minute ring buffer (request count + 5xx count) backing
 *     `ratePerMinute` (current minute) and `errorRate` (last 5 minutes)
 *   - Redis cache hits/misses
 *
 * `snapshot()` returns the `GET /api/v1/metrics` body from the Epic 33 seam
 * contract (the `alerts` block is composed by the metrics controller from
 * `AlertService` in Story 33-5). `getRequestWindowStats(windowSeconds)` is the
 * additive window query the alert evaluator uses for a configurable error-rate
 * window (the snapshot's `errorRate` stays fixed at 300 s per the contract).
 */

/** Finite latency bucket upper bounds in milliseconds (the +Inf bucket is implicit). */
export const LATENCY_BUCKETS_MS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000] as const;

/** Request-rate window (`ratePerMinute` is the current one-minute bucket). */
export const REQUEST_WINDOW_SECONDS = 60;

/** Error-rate window (`errorRate` is 5xx / total over the last 5 one-minute buckets). */
export const ERROR_WINDOW_SECONDS = 300;

/** Number of one-minute buckets in the rolling ring buffer. */
export const WINDOW_BUCKET_COUNT = 15;

const MINUTE_MS = 60_000;
const ERROR_WINDOW_BUCKETS = ERROR_WINDOW_SECONDS / REQUEST_WINDOW_SECONDS;

export type StatusClass = "2xx" | "3xx" | "4xx" | "5xx";

const STATUS_CLASSES: readonly StatusClass[] = ["2xx", "3xx", "4xx", "5xx"];

export interface RecordRequestInput {
  method: string;
  status: number;
  durationMs: number;
}

export interface RequestWindowStats {
  /** Total requests recorded in the window (one-minute bucket granularity). */
  total: number;
  /** 5xx responses recorded in the window. */
  errors5xx: number;
}

export interface MetricsSnapshot {
  timestamp: string;
  uptimeSeconds: number;
  requests: {
    total: number;
    windowSeconds: number;
    ratePerMinute: number;
    errorRate: number;
    errorWindowSeconds: number;
    byStatusClass: Record<StatusClass, number>;
    byMethod: Record<string, number>;
  };
  latencyMs: {
    count: number;
    p50: number;
    p95: number;
    p99: number;
    max: number;
  };
  cache: {
    redis: {
      hits: number;
      misses: number;
      total: number;
      hitRate: number | null;
    };
  };
}

interface RingBucket {
  /** Minute index (`Math.floor(epochMs / 60_000)`) this slot holds, or -1 when empty. */
  minuteStart: number;
  count: number;
  errors5xx: number;
}

function createStatusClassCounts(): Record<StatusClass, number> {
  return Object.fromEntries(STATUS_CLASSES.map((statusClass) => [statusClass, 0])) as Record<
    StatusClass,
    number
  >;
}

function createRing(): RingBucket[] {
  return Array.from({ length: WINDOW_BUCKET_COUNT }, () => ({
    minuteStart: -1,
    count: 0,
    errors5xx: 0,
  }));
}

// ── Module-singleton state ─────────────────────────────────────────────────

let totalRequests = 0;
let statusClassCounts: Record<StatusClass, number> = createStatusClassCounts();
const byMethod = new Map<string, number>();

/** Per-bucket counts for `LATENCY_BUCKETS_MS` plus the trailing `+Inf` bucket. */
const bucketCounts: number[] = new Array<number>(LATENCY_BUCKETS_MS.length + 1).fill(0);
let latencyCount = 0;
let latencySum = 0;
let latencyMax = 0;

let ring: RingBucket[] = createRing();

let cacheHits = 0;
let cacheMisses = 0;

// ── Helpers ────────────────────────────────────────────────────────────────

function statusClassOf(status: number): StatusClass | undefined {
  if (!Number.isFinite(status) || status < 200 || status > 599) return undefined;
  return `${Math.floor(status / 100)}xx` as StatusClass;
}

function bucketIndexFor(durationMs: number): number {
  for (let i = 0; i < LATENCY_BUCKETS_MS.length; i++) {
    if (durationMs <= LATENCY_BUCKETS_MS[i]) return i;
  }
  return LATENCY_BUCKETS_MS.length; // +Inf overflow bucket
}

function recordMinute(minuteStart: number, isError5xx: boolean): void {
  const slot = ((minuteStart % WINDOW_BUCKET_COUNT) + WINDOW_BUCKET_COUNT) % WINDOW_BUCKET_COUNT;
  const bucket = ring[slot];
  if (bucket.minuteStart !== minuteStart) {
    ring[slot] = {
      minuteStart,
      count: 1,
      errors5xx: isError5xx ? 1 : 0,
    };
    return;
  }
  bucket.count += 1;
  if (isError5xx) bucket.errors5xx += 1;
}

function percentile(q: number): number {
  if (latencyCount === 0) return 0;
  // A single sample is exact: the quantile equals that sample (== sum).
  if (latencyCount === 1) return Math.round(latencySum);

  const target = q * latencyCount;
  let cumulative = 0;
  for (let i = 0; i < bucketCounts.length; i++) {
    const count = bucketCounts[i];
    if (count === 0) continue;
    if (cumulative + count >= target) {
      let estimate: number;
      if (i === LATENCY_BUCKETS_MS.length) {
        // +Inf overflow bucket — the observed max is the best available estimate.
        estimate = latencyMax;
      } else {
        const lower = i === 0 ? 0 : LATENCY_BUCKETS_MS[i - 1];
        const upper = LATENCY_BUCKETS_MS[i];
        const fraction = (target - cumulative) / count;
        estimate = lower + (upper - lower) * fraction;
      }
      return Math.round(Math.max(0, Math.min(estimate, latencyMax)));
    }
    cumulative += count;
  }
  return Math.round(latencyMax);
}

function windowStats(nowMinute: number): {
  currentMinuteCount: number;
  windowCount: number;
  windowErrors: number;
} {
  let currentMinuteCount = 0;
  let windowCount = 0;
  let windowErrors = 0;
  const firstMinute = nowMinute - (ERROR_WINDOW_BUCKETS - 1);
  for (const bucket of ring) {
    if (bucket.minuteStart === nowMinute) currentMinuteCount += bucket.count;
    if (bucket.minuteStart >= firstMinute && bucket.minuteStart <= nowMinute) {
      windowCount += bucket.count;
      windowErrors += bucket.errors5xx;
    }
  }
  return { currentMinuteCount, windowCount, windowErrors };
}

// ── Public API ─────────────────────────────────────────────────────────────

/** Record one completed HTTP request (called by the access-log middleware). */
export function recordRequest(input: RecordRequestInput): void {
  const method = input.method.trim().toUpperCase() || "UNKNOWN";
  const status = input.status;
  const durationMs =
    Number.isFinite(input.durationMs) && input.durationMs > 0 ? input.durationMs : 0;

  totalRequests += 1;

  const statusClass = statusClassOf(status);
  if (statusClass !== undefined) statusClassCounts[statusClass] += 1;
  byMethod.set(method, (byMethod.get(method) ?? 0) + 1);

  const bucketIndex = bucketIndexFor(durationMs);
  bucketCounts[bucketIndex] += 1;
  latencyCount += 1;
  latencySum += durationMs;
  if (durationMs > latencyMax) latencyMax = durationMs;

  const minuteStart = Math.floor(Date.now() / MINUTE_MS);
  recordMinute(minuteStart, statusClass === "5xx");
}

/** Record a Redis cache hit (wired by `CacheService` in Story 33-4). */
export function recordCacheHit(): void {
  cacheHits += 1;
}

/** Record a Redis cache miss (wired by `CacheService` in Story 33-4). */
export function recordCacheMiss(): void {
  cacheMisses += 1;
}

/**
 * Aggregate request / 5xx counts over the last `windowSeconds`, read from the
 * one-minute ring buffer (Epic 33 / Story 33-5 — backs the configurable
 * `ALERT_ERROR_RATE_WINDOW_SECONDS` alert window).
 *
 * Granularity is one minute: the window spans `ceil(windowSeconds / 60)`
 * buckets including the current minute, clamped to the 15-bucket ring.
 */
export function getRequestWindowStats(windowSeconds: number): RequestWindowStats {
  const bucketCount = Number.isFinite(windowSeconds)
    ? Math.min(WINDOW_BUCKET_COUNT, Math.max(1, Math.ceil(windowSeconds / REQUEST_WINDOW_SECONDS)))
    : ERROR_WINDOW_BUCKETS;
  const nowMinute = Math.floor(Date.now() / MINUTE_MS);
  const firstMinute = nowMinute - (bucketCount - 1);
  let total = 0;
  let errors5xx = 0;
  for (const bucket of ring) {
    if (bucket.minuteStart >= firstMinute && bucket.minuteStart <= nowMinute) {
      total += bucket.count;
      errors5xx += bucket.errors5xx;
    }
  }
  return { total, errors5xx };
}

/** Cheap, allocation-bounded snapshot of the current metrics state. */
export function snapshot(): MetricsSnapshot {
  const now = Date.now();
  const nowMinute = Math.floor(now / MINUTE_MS);
  const { currentMinuteCount, windowCount, windowErrors } = windowStats(nowMinute);

  const methodCounts: Record<string, number> = {};
  for (const [method, count] of byMethod) {
    methodCounts[method] = count;
  }

  const cacheTotal = cacheHits + cacheMisses;

  return {
    timestamp: new Date(now).toISOString(),
    uptimeSeconds: process.uptime(),
    requests: {
      total: totalRequests,
      windowSeconds: REQUEST_WINDOW_SECONDS,
      ratePerMinute: currentMinuteCount,
      errorRate: windowCount === 0 ? 0 : windowErrors / windowCount,
      errorWindowSeconds: ERROR_WINDOW_SECONDS,
      byStatusClass: { ...statusClassCounts },
      byMethod: methodCounts,
    },
    latencyMs: {
      count: latencyCount,
      p50: percentile(0.5),
      p95: percentile(0.95),
      p99: percentile(0.99),
      max: Math.round(latencyMax),
    },
    cache: {
      redis: {
        hits: cacheHits,
        misses: cacheMisses,
        total: cacheTotal,
        hitRate: cacheTotal === 0 ? null : cacheHits / cacheTotal,
      },
    },
  };
}

/** Clear all recorded metrics (tests and manual resets). */
export function reset(): void {
  totalRequests = 0;
  statusClassCounts = createStatusClassCounts();
  byMethod.clear();
  bucketCounts.fill(0);
  latencyCount = 0;
  latencySum = 0;
  latencyMax = 0;
  ring = createRing();
  cacheHits = 0;
  cacheMisses = 0;
}

/** Module-singleton facade (import either this or the named functions). */
export const metricsRegistry = {
  recordRequest,
  recordCacheHit,
  recordCacheMiss,
  getRequestWindowStats,
  snapshot,
  reset,
};
