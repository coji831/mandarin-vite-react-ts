---
purpose: "Story 33-4 — GET /api/v1/metrics bearer-guarded JSON snapshot + CacheService Redis hit/miss counters (and the missing cacheMiss log)"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 33-4: Metrics Endpoint & Redis Cache Hit/Miss Counters

**Status:** completed

## Requirement

**As an** operator, **I want** a bearer-guarded `GET /api/v1/metrics` JSON snapshot fed by the
request metrics and the Redis cache hit/miss counters, **so that** request rate, errors, latency and
cache hit-rate are observable without a vendor.

### Acceptance criteria

- [x] New `apps/backend/src/modules/observability/` with `observability.module.ts` +
      `metrics-nest.controller.ts` (`GET /v1/metrics` via `ROUTE_PATTERNS.metrics`) wired in
      `nest/app.module.ts`. _Verify: module wiring test + `npm run check:module-boundaries`._
- [x] Auth: `Authorization: Bearer <METRICS_TOKEN>` compared with `crypto.timingSafeEqual`;
      `METRICS_TOKEN` unset -> 404; missing/wrong -> 401
      `{ code: "METRICS_UNAUTHORIZED", message: "Unauthorized", requestId }`; valid -> 200.
      _Verify: `metrics-nest.controller.test.ts` auth matrix 404/401/200._
- [x] 200 shape: `{ timestamp, uptimeSeconds, requests: { total, windowSeconds, ratePerMinute, errorRate, errorWindowSeconds, byStatusClass, byMethod }, latencyMs: { count, p50, p95, p99, max }, cache: { redis: { hits, misses, total, hitRate } } }` (the `alerts` block lands in 33-5 per the Rules);
      `hitRate: null` when `total = 0`. _Verify: controller shape test + registry hit-rate math._
- [x] `CacheService.get` feeds the registry (`recordCacheHit` on a non-null value, `recordCacheMiss`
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

| Command                                                                                                | Result                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                      | Pass — 0 errors                                                                                                                           |
| `npm run lint`                                                                                         | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                       |
| `npm test` (changed)                                                                                   | Pass — backend 69 files / 725 tests, shared-constants 6 files / 44 tests, shared-utils 3 files / 82 tests; frontend no changed test files |
| `cd apps/backend && npx vitest run src/modules/observability src/shared/infrastructure/cache src/nest` | Pass — 12 files / 87 tests                                                                                                                |
| `npm run test:full --workspace=@mandarin/backend`                                                      | Pass — 126 files / 1316 tests                                                                                                             |
| `npm run format:check:changed` (`npx prettier --write` on touched files)                               | Pass — 14 changed files vs HEAD, 13 checked, 1 skipped as unknown (`.env.example`); every checked file formatted                          |
| `npm run build`                                                                                        | Pass — backend `tsc -p tsconfig.build.json`, frontend `tsc -b && vite build`                                                              |
| `npm run check:module-boundaries`                                                                      | Pass — 0 violations, naming guard clean                                                                                                   |

## Status

- Commits: `feat(story-33-4): metrics endpoint + redis cache hit/miss counters` —
  `modules/observability/{observability.module.ts, observability.config.ts,
nest/metrics-nest.controller.ts}` (`GET /v1/metrics`, bearer `METRICS_TOKEN` via
  `crypto.timingSafeEqual`, 404 unset / 401 `METRICS_UNAUTHORIZED` / 200 registry snapshot), wired
  in `nest/app.module.ts`; `CacheService.get` now calls `logger.cacheMiss(key)` and records
  hit/miss counters in the metrics registry; `config.observability.metricsToken` + `.env.example`
  `METRICS_TOKEN` (no default); `shared/docs/openapi.yaml` `/v1/metrics` path + `MetricsResponse`
  schema (route/module counts updated to 62 / 19 in the header + `goal-router-openapi.test.ts`);
  controller/module/openapi/config/CacheService tests.
- Not done / limitations: alert state in the `alerts` block lands in 33-5; the operations docs
  update (`caching-patterns.md`, `deployment.md`) lands in 33-9. `METRICS_TOKEN` must be set in the
  Railway environment to enable the surface (unset stays dark — 404, no default secret). The
  metrics snapshot is in-process only and resets on restart; JSON only (no Prometheus text).
  `CacheService.get` records nothing for a no-op cache (no Redis client) or a Redis error, so
  outages/config state do not distort the Redis hit-rate.
