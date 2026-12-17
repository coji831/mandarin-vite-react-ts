---
purpose: "Story 33-2 — Access-log middleware (method/path/status/duration/requestId, exclusions) + in-process metrics registry"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 33-2: Access-Log Middleware & In-Process Metrics Registry

**Status:** completed

## Requirement

**As a** backend engineer, **I want** an access-log middleware and a zero-dependency in-process
metrics registry, **so that** every non-probe request emits one structured `http_request` line with
its requestId and the request-rate/error/latency counters exist for `/metrics` and alerting.

### Acceptance criteria

- [x] `apps/backend/src/nest/access-log.middleware.ts` mounted in `configureNestShellApp` after
      `requestIdMiddleware` and before the rate limiters; logs on `res.on("finish")` with start
      timestamp: `event: "http_request"`, `service: "AccessLog"`, `context: { method, path, status, durationMs }`,
      `requestId = req.requestId`; excludes `/api/v1/live`, `/api/v1/ready`, `/api/v1/health`,
      `/api-docs*`, `/favicon.ico`; no sampling; `ACCESS_LOG_ENABLED` (default `true`; `"false"`
      disables the log line, metrics still record); `req.path` only. _Verify:
      `nest/__tests__/access-log.middleware.test.ts`._
- [x] `shared/observability/metrics-registry.ts` — module singleton: request total, by status class
      (`2xx/3xx/4xx/5xx`), by method, latency histogram (buckets
      `[5,10,25,50,100,250,500,1000,2500,5000,10000,+Inf]` ms, count, sum, max), 15 one-minute
      buckets (count + 5xx count), cache hits/misses; API `recordRequest`, `recordCacheHit`,
      `recordCacheMiss`, `snapshot()`, `reset()`. _Verify: `metrics-registry.test.ts` (counters,
      percentiles, rolling window, reset)._
- [x] The access-log middleware calls `metrics.recordRequest({ method, status, durationMs })`;
      `config.observability` + `.env.example` add `ACCESS_LOG_ENABLED`. _Verify: middleware test +
      config test._

### Rules

- No `prom-client`, no vendor (D12); module singleton, not DI, so `CacheService` and the middleware
  import it without constructor changes.
- Exclusions are deliberate: a 503 `/ready` must not flood logs or fire the error-rate alert; mounting
  before the limiters records 429s (D6).
- Never log query strings, headers, cookies or bodies (D5).
- In-process only — resets on restart; no Prometheus text in v1.
- No `/metrics` route, no auth, no alert evaluator, no `CacheService` counter wiring in this story.

## Verification

| Command                                                                                                       | Result                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                             | Pass — 0 errors                                                                                                                           |
| `npm run lint`                                                                                                | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                       |
| `npm test` (changed)                                                                                          | Pass — backend 84 files / 904 tests, shared-constants 6 files / 44 tests, shared-utils 3 files / 82 tests; frontend no changed test files |
| `cd apps/backend && npx vitest run src/nest src/shared/observability src/shared/config src/shared/middleware` | Pass — 15 files / 136 tests                                                                                                               |
| `npm run test:full --workspace=@mandarin/backend`                                                             | Pass — 118 files / 1247 tests                                                                                                             |
| `npm run format:check:changed` (`npx prettier --write` on touched files)                                      | Pass — 10 changed files vs HEAD, 9 checked, 1 skipped as unknown (`.env.example`); every checked file formatted                           |
| `npm run build`                                                                                               | Pass — backend `tsc -p tsconfig.build.json`, frontend `tsc -b && vite build`                                                              |
| `npm run check:module-boundaries`                                                                             | Pass — 0 violations, naming guard clean                                                                                                   |

## Status

- Commits: `feat(story-33-2): access-log middleware + in-process metrics registry` —
  `shared/observability/metrics-registry.ts` (module singleton: counters, histogram, 15-bucket
  ring buffer, cache counters, snapshot/reset), `nest/access-log.middleware.ts` + mount in
  `nest/configure-app.ts` (after `requestIdMiddleware`, before the limiters), additive
  `requestCompleted` status/requestId details in `shared/utils/logger.ts`,
  `config.observability.accessLogEnabled` + `.env.example` `ACCESS_LOG_ENABLED`, and the
  registry / middleware / config / logger tests.
- Not done / limitations: `/metrics` endpoint + bearer guard land in 33-4; alerting in 33-5;
  `CacheService` counter wiring in 33-4. The registry snapshot omits the `alerts` block (added in
  33-4/33-5). Latency p50/p95/p99 are approximated from the fixed buckets (linear interpolation
  inside the containing bucket, clamped to observed max) and `sum` is tracked internally only.
  In-process state resets on restart; requests that never emit `res` `finish` (aborted sockets)
  are not access-logged or counted.
