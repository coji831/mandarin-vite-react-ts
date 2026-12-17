---
purpose: "Story 33-4 — GET /api/v1/metrics bearer-guarded JSON snapshot + CacheService Redis hit/miss counters (and the missing cacheMiss log)"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-4: Metrics Endpoint & Redis Cache Hit/Miss Counters

**Status:** planned

## Requirement

**As an** operator, **I want** a bearer-guarded `GET /api/v1/metrics` JSON snapshot fed by the
request metrics and the Redis cache hit/miss counters, **so that** request rate, errors, latency and
cache hit-rate are observable without a vendor.

### Acceptance criteria

- [ ] New `apps/backend/src/modules/observability/` with `observability.module.ts` +
      `metrics-nest.controller.ts` (`GET /v1/metrics` via `ROUTE_PATTERNS.metrics`) wired in
      `nest/app.module.ts`. _Verify: module wiring test + `npm run check:module-boundaries`._
- [ ] Auth: `Authorization: Bearer <METRICS_TOKEN>` compared with `crypto.timingSafeEqual`;
      `METRICS_TOKEN` unset -> 404; missing/wrong -> 401
      `{ code: "METRICS_UNAUTHORIZED", message: "Unauthorized", requestId }`; valid -> 200.
      _Verify: `metrics-nest.controller.test.ts` auth matrix 404/401/200._
- [ ] 200 shape: `{ timestamp, uptimeSeconds, requests: { total, windowSeconds, ratePerMinute, errorRate, errorWindowSeconds, byStatusClass, byMethod }, latencyMs: { count, p50, p95, p99, max }, cache: { redis: { hits, misses, total, hitRate } }, alerts: { error_rate, redis_connectivity, gemini_failure, tts_failure } }`;
      `hitRate: null` when `total = 0`. _Verify: controller shape test + registry hit-rate math._
- [ ] `CacheService.get` feeds the registry (`recordCacheHit` on a non-null value, `recordCacheMiss`
      on null) **and starts calling `logger.cacheMiss(key)`**; `AudioSynthesizer`/`GcsFileStore`
      cache logs stay log-only; `shared/config/index.ts` + `.env.example` add `METRICS_TOKEN` (no
      default); openapi path added. _Verify: updated `CacheService` tests._

### Rules

- No default secret: unset `METRICS_TOKEN` -> 404 (security.md §2); never log the token.
- JSON only — no Prometheus text in v1; no persistence (in-process, resets on restart).
- Only `CacheService.get` feeds the Redis hit-rate — `AudioSynthesizer`/`GcsFileStore` are GCS path
  caches, log-only (D13).
- The `alerts` block is a placeholder until 33-5 fills it; no alert evaluator in this story.
- Premise correction adopted: `CacheService.get` never logged `cacheMiss` before — this story adds
  the call.

## Verification

| Command                                           | Result       |
| ------------------------------------------------- | ------------ |
| `npm run typecheck --workspace=@mandarin/backend` | TBD at close |
| `npm run lint`                                    | TBD at close |
| `npm test` (changed)                              | TBD at close |
| `npm run check:module-boundaries`                 | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: alert state in the `alerts` block lands in 33-5; the operations docs
  update (`caching-patterns.md`, `deployment.md`) lands in 33-9.
