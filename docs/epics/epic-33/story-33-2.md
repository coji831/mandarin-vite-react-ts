---
purpose: "Story 33-2 — Access-log middleware (method/path/status/duration/requestId, exclusions) + in-process metrics registry"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-2: Access-Log Middleware & In-Process Metrics Registry

**Status:** planned

## Requirement

**As a** backend engineer, **I want** an access-log middleware and a zero-dependency in-process
metrics registry, **so that** every non-probe request emits one structured `http_request` line with
its requestId and the request-rate/error/latency counters exist for `/metrics` and alerting.

### Acceptance criteria

- [ ] `apps/backend/src/nest/access-log.middleware.ts` mounted in `configureNestShellApp` after
      `requestIdMiddleware` and before the rate limiters; logs on `res.on("finish")` with start
      timestamp: `event: "http_request"`, `service: "AccessLog"`, `context: { method, path, status, durationMs }`,
      `requestId = req.requestId`; excludes `/api/v1/live`, `/api/v1/ready`, `/api/v1/health`,
      `/api-docs*`, `/favicon.ico`; no sampling; `ACCESS_LOG_ENABLED` (default `true`; `"false"`
      disables the log line, metrics still record); `req.path` only. _Verify:
      `nest/__tests__/access-log.middleware.test.ts`._
- [ ] `shared/observability/metrics-registry.ts` — module singleton: request total, by status class
      (`2xx/3xx/4xx/5xx`), by method, latency histogram (buckets
      `[5,10,25,50,100,250,500,1000,2500,5000,10000,+Inf]` ms, count, sum, max), 15 one-minute
      buckets (count + 5xx count), cache hits/misses; API `recordRequest`, `recordCacheHit`,
      `recordCacheMiss`, `snapshot()`, `reset()`. _Verify: `metrics-registry.test.ts` (counters,
      percentiles, rolling window, reset)._
- [ ] The access-log middleware calls `metrics.recordRequest({ method, status, durationMs })`;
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

| Command                                           | Result       |
| ------------------------------------------------- | ------------ |
| `npm run typecheck --workspace=@mandarin/backend` | TBD at close |
| `npm run lint`                                    | TBD at close |
| `npm test` (changed)                              | TBD at close |
| `npx prettier --check` on touched files           | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: `/metrics` endpoint + bearer guard land in 33-4; alerting in 33-5;
  `CacheService` counter wiring in 33-4.
