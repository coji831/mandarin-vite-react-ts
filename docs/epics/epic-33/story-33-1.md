---
purpose: "Story 33-1 — Structured JSON logger, ALS request context, redaction and the Epic 33 ROUTE_PATTERNS constants"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 33-1: Structured JSON Logger, Request Context & Route Constants

**Status:** completed

## Requirement

**As a** backend engineer, **I want** `ROUTE_PATTERNS` to declare the Epic 33 routes and one
structured JSON logger that emits level, service, event, requestId and redacted context, **so that**
every backend log line is machine-parseable, correlates to one request, and later stories build on
one contract.

### Acceptance criteria

- [x] `packages/shared-constants/src/index.js` adds `live: "/v1/live"`, `ready: "/v1/ready"`,
      `metrics: "/v1/metrics"`, `clientErrors: "/v1/client-errors"`; `health: "/v1/health"` stays;
      `index.d.ts` declares the four new keys. _Verify: shared-constants route test + typecheck._
- [x] `apps/backend/src/shared/utils/logger.ts` emits one JSON line per call
      `{ timestamp, level, service, message, requestId?, event?, context }` — `info`/`debug` ->
      stdout, `warn`/`error` -> stderr; same `createLogger(prefix)` factory and method names
      (`info`, `error`, `warn`, `debug`, `cacheHit`, `cacheMiss`, `requestReceived`,
      `requestCompleted`); `LOG_LEVEL` (`debug|info|warn|error`, default `info`, invalid -> warn once + `info`) read from `process.env` directly; logger does not import `config`. _Verify:
      `shared/observability/__tests__/logger.test.ts`._
- [x] `shared/observability/request-context.ts` (AsyncLocalStorage: `requestContext`,
      `currentRequestId()`, `runWithRequestId(id, fn)`); `requestIdMiddleware` wraps `next()` in it;
      the logger lifts `currentRequestId()` (or an explicit `context.requestId`) to the top-level
      `requestId`; incoming `X-Request-Id` accepted only if it matches `^[A-Za-z0-9._-]{8,64}$`,
      else a fresh UUID. _Verify: `request-context.test.ts`; updated
      `middleware/__tests__/errorHandler.test.ts`._
- [x] `shared/observability/redact.ts` deep-walk (max depth 5, cycle-safe, max string 500 chars):
      keys matching `/authorization|cookie|set-cookie|password|token|secret|email|jwt|api[_-]?key|credentials/i`
      -> `"[REDACTED]"`; `(msg, Error)` -> `context.error = { name, message, stack }`; plain object
      merged into `context`; other args -> `context.args`; `config.observability.logLevel` mirrors
      `LOG_LEVEL`; `.env.example` documents `LOG_LEVEL`; `nest/exception.filter.ts` passes context
      with top-level requestId. _Verify: `redact.test.ts` + exception-filter test._

### Rules

- Keep the same `createLogger` factory and method names — the 55 production call sites and the
  existing `createLogger` test mocks stay unchanged; new behaviour lives inside the methods (D3).
- The logger must not import `shared/config` (the config imports the logger — cycle); it reads
  `process.env.LOG_LEVEL` itself (D2).
- `cacheHit`/`cacheMiss` emit at debug with `event: "cache_hit" | "cache_miss"` and never increment
  counters (the registry lands in 33-2, the `CacheService` wiring in 33-4).
- `ROUTE_PATTERNS.health` is a legacy alias — never remove or repoint it (seam contract, OI-10).
- No access-log middleware, no health/metrics/alert/capture behaviour in this story.

## Verification

| Command                                                                                                                            | Result                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                  | Pass — 0 errors                                                                                                                                                                                                           |
| `npm run lint`                                                                                                                     | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                                                                                                       |
| `npm test` (changed)                                                                                                               | Pass — backend 89 files / 922 tests, frontend 145 files / 1044 tests, shared-constants 6 files / 44 tests, shared-utils 3 files / 82 tests; plus `npm run test:full --workspace=@mandarin/backend` 115 files / 1213 tests |
| `npx prettier --check` on touched files                                                                                            | Pass — `npm run format:check:changed`: 21 changed files, every changed file formatted                                                                                                                                     |
| `npm run build`                                                                                                                    | Pass — backend `tsc -p tsconfig.build.json`, frontend `tsc -b && vite build`                                                                                                                                              |
| `npm run check:module-boundaries`                                                                                                  | Pass — 0 violations, naming guard clean                                                                                                                                                                                   |
| `cd apps/backend && npx vitest run src/shared/observability src/shared/middleware src/nest src/shared/config src/modules/activity` | Pass — 23 files / 206 tests                                                                                                                                                                                               |

## Status

- Commits: structured JSON logger + ALS request context + redaction + `ROUTE_PATTERNS` observability
  routes + `config.observability.logLevel` + `.env.example` `LOG_LEVEL` (story, code, tests).
- Not done / limitations: route constants + logger only; access-log middleware and metrics registry
  land in 33-2; health, metrics, alert and capture behaviour land in 33-3–33-8.
