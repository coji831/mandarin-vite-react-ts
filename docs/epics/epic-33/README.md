---
purpose: "Epic 33 pack — Observability & Production Hardening: goal, scope, seam contracts, story table, acceptance criteria, deferrals, edge cases, design note, verification record"
status: completed
last-verified: 2026-12-18
type: planning
---

# Epic 33: Observability & Production Hardening

**Status:** completed — closed 2026-12-17 on 33-1–33-10 (evidence:
[verification-artifact-33-10.md](verification-artifact-33-10.md))

**Binding text:** [`docs/planning/epics/epic-33.md`](../../planning/epics/epic-33.md) (wins on conflict;
its BR pre-answers and the owner-only Q1 default — confirm — are adopted below). Consumers: Epic 34
(`AICallLog`/cost — depends on 33's P1/P2 structured logging before it closes), Epic 47 (observability),
Epic 48 (release gate); OI-10 in [`open-items-oi-1-10.md`](../../planning/open-items-oi-1-10.md);
sequencing in [`epics-25-49.md`](../../planning/epics-25-49.md). **UI:** ErrorBoundary fallback screen +
error-capture consent banner — see [Design note](#design-note-ui-epics-only). The binding epic's
`design spec TBD` line is resolved by this pack's Design note; the planning epic itself is not edited
in this commit.

## Goal

Close the P1–P6/P10 observability gaps with a lightweight in-repo spine — structured JSON logs,
access-log middleware, a `/live`/`/ready` health split, a global ErrorBoundary with consent-gated
PII-safe client error capture, a metrics surface and in-repo alerting — so `AICallLog`/SSE (Epic 34)
are interpretable and probes no longer bill Gemini. **In-repo is the deliverable** (no satellite).
**Closes first, without `AICallLog`** — the cost slice is Epic 34's.

## Scope

**In:**

- **P1** structured JSON logging with levels and requestId/traceId; **P2** request/access-log
  middleware (method/path/status/duration/requestId).
- **P3** health split — `/api/v1/live` (no deps) vs `/api/v1/ready` (deps) — plus a low-frequency
  Gemini check so probes no longer bill Gemini; legacy `/api/v1/health` alias kept (OI-10);
  `apps/backend/railway.toml` `healthcheckPath` repointed to liveness.
- **P4** frontend global ErrorBoundary + consent-gated, PII-safe client error capture reusing
  requestId; `POST /api/v1/client-errors`.
- **P5-app** metrics surface — `/api/v1/metrics`: request rate/errors/latency + Redis cache hit-rate
  (fed by `CacheService.get`).
- **P6** alerting wired on error-rate, Redis connectivity, Gemini/TTS failure.
- **P10** console hygiene — backend `src` has zero `console.*` after the logger rewrite (the
  server-side feature-flag store is Epic 34's).
- Verification artifact + Tier 1/Tier 2 close evidence; operations/API docs truth pass.

**Out (and receivers):**

- `AICallLog`, `usageMetadata` parsing (P7), cost-per-feature metrics and AI-cost alerting -> epic 34
  (S-02; 33 closes first without `AICallLog`; the gateway epic owns the log and the cost surface).
- Funnel / activation capture (P9/G7) -> deferred by O3 (owner-decision item, not built here).
- Full OTel / Sentry SDK -> not v1 (recorded as a known limitation in the binding epic per C5).
- Prometheus text exposition, metrics persistence, pager / third-party alert vendor -> not v1
  (in-process JSON snapshot, transition log lines, no vendor).
- Frontend `console.*` hygiene -> not in scope (backend only).
- Server-side feature-flag store (P10 clause 4) -> epic 34.

## Seam contracts

**`ROUTE_PATTERNS`** (`packages/shared-constants/src/index.js` + `index.d.ts`) — declared in the first
story (33-1); all under the existing `/api` global prefix (`apps/backend/src/nest/configure-app.ts`):

| Key            | Value               | Notes                                        |
| -------------- | ------------------- | -------------------------------------------- |
| `health`       | `/v1/health`        | unchanged — legacy alias (OI-10)             |
| `live`         | `/v1/live`          | new — liveness, no dependencies              |
| `ready`        | `/v1/ready`         | new — readiness, dependencies                |
| `metrics`      | `/v1/metrics`       | new — bearer-guarded, not consumed by the FE |
| `clientErrors` | `/v1/client-errors` | new — `POST` from the FE capture path        |

No consumer epic imports a 33 type. `packages/shared-types` gains one additive optional field only:
`NormalizedError.requestId?: string`.

### Routes and response shapes

**`GET /api/v1/live` -> 200** (always, no deps, no awaits):

```json
{ "status": "ok", "timestamp": "2026-12-17T12:00:00.000Z", "uptime": 1234.56 }
```

**`GET /api/v1/ready` -> 200 | 503** — live checks in parallel, 2 s timeout each: `redis` ping,
`database` (`prisma.$queryRaw` `SELECT 1`), `ttsCache` (GCS TTS-cache path metadata probe, e.g.
`audio/.health-probe`). 200 when all three ok (`"status": "ready"`), 503 otherwise
(`"status": "not_ready"`, failing `checks.*.ok=false`). `gemini` is informational and **never**
affects the status code (no Gemini call on this path):

```json
{
  "status": "ready",
  "timestamp": "2026-12-17T12:00:00.000Z",
  "uptime": 1234.56,
  "checks": {
    "redis": { "ok": true, "latencyMs": 3 },
    "database": { "ok": true, "latencyMs": 12 },
    "ttsCache": { "ok": true, "latencyMs": 8 }
  },
  "gemini": {
    "ok": true,
    "checkedAt": "2026-12-17T11:45:00.000Z",
    "ageSeconds": 900,
    "stale": false
  }
}
```

**`GET /api/v1/health` (legacy alias) -> 200, exact 5 keys** — no new key (no `deprecated`), so the
"exact key set" parity test and `pr-smoke` boolean asserts hold. Values re-sourced with no external
call per probe: `services.gemini` = cached Gemini monitor (boolean, `false` until the first interval
check lands), `services.tts` = ttsCache check, `cache.redis.connected` = live redis check:

```json
{
  "status": "ok",
  "timestamp": "…",
  "uptime": 1234.56,
  "services": { "gemini": true, "tts": true },
  "cache": { "redis": { "connected": true } }
}
```

500 (assembly throws): `{ "error": "Internal Server Error", "code": "HEALTH_CHECK_FAILED", "message": "Failed to perform health check" }` — unchanged.

**`GET /api/v1/metrics`** — `Authorization: Bearer <METRICS_TOKEN>` compared with
`crypto.timingSafeEqual`; `METRICS_TOKEN` unset -> **404**; missing/wrong -> **401**
`{ "code": "METRICS_UNAUTHORIZED", "message": "Unauthorized", "requestId": "…" }`; valid -> **200**
JSON snapshot. `hitRate: null` when `total = 0`. JSON only — no Prometheus text in v1:

```json
{
  "timestamp": "2026-12-17T12:00:00.000Z",
  "uptimeSeconds": 1234.5,
  "requests": {
    "total": 10234,
    "windowSeconds": 60,
    "ratePerMinute": 43.2,
    "errorRate": 0.0021,
    "errorWindowSeconds": 300,
    "byStatusClass": { "2xx": 9800, "3xx": 12, "4xx": 400, "5xx": 22 },
    "byMethod": { "GET": 9000, "POST": 1234 }
  },
  "latencyMs": { "count": 10234, "p50": 12, "p95": 145, "p99": 320, "max": 2100 },
  "cache": { "redis": { "hits": 300, "misses": 100, "total": 400, "hitRate": 0.75 } },
  "alerts": {
    "error_rate": { "state": "ok", "value": 0.0021, "threshold": 0.05 },
    "redis_connectivity": { "state": "ok" },
    "gemini_failure": { "state": "ok" },
    "tts_failure": { "state": "ok" }
  }
}
```

**`POST /api/v1/client-errors` -> 202** — public, 30/min/IP (`CLIENT_ERRORS_LIMITER_CONFIG`), strict
Zod schema (unknown keys rejected). Request: `{ name ≤100, message ≤200, route ≤120 (pathname only), source: "error" | "unhandledrejection" | "react-boundary", requestId? }`. Response 202:
`{ "accepted": true, "requestId": "…" }`. Invalid -> 400
`{ "code": "VALIDATION_ERROR", "message": "…", "requestId": "…" }`. Writes one structured log line
(`event: "client_error"`), no store:

```json
{
  "name": "TypeError",
  "message": "Cannot read properties of undefined (reading 'x')",
  "route": "/learn/speaking",
  "source": "unhandledrejection",
  "requestId": "uuid"
}
```

### Log line JSON (single line, stdout/stderr)

One JSON line per call: `info`/`debug` -> `process.stdout.write`, `warn`/`error` ->
`process.stderr.write`. `event` is the machine tag (`http_request`, `cache_hit`, `cache_miss`,
`alert`, `client_error`, `gemini_health_check`); argument mapping — `(msg, Error)` ->
`context.error = { name, message, stack }`, `(msg, plainObject)` merged into `context`, other args ->
`context.args`. Redaction (max depth 5, cycle-safe, max string 500 chars): keys matching
`/authorization|cookie|set-cookie|password|token|secret|email|jwt|api[_-]?key|credentials/i` ->
`"[REDACTED]"`; never log bodies, headers, cookies or query strings. Access log uses `req.path` and
excludes `/api/v1/live`, `/api/v1/ready`, `/api/v1/health`, `/api-docs*`, `/favicon.ico`.

```json
{
  "timestamp": "…",
  "level": "info",
  "service": "AccessLog",
  "message": "HTTP request completed",
  "requestId": "0e8f…",
  "event": "http_request",
  "context": { "method": "GET", "path": "/api/v1/words/字", "status": 200, "durationMs": 42 }
}
```

- Cache: `{ level: "debug", service: "CacheService", message: "Cache hit", event: "cache_hit", context: { key } }` (same for `cache_miss`); `cacheHit`/`cacheMiss` never increment counters (33-4 wires `CacheService.get` to the registry — including the previously missing `cacheMiss` log).
- Alert: `{ level: "error" | "warn", service: "AlertService", message: "alert firing", event: "alert", context: { alert: "error_rate" | "redis_connectivity" | "gemini_failure" | "tts_failure", severity: "critical" | "warning", state: "firing" | "resolved", value, threshold, windowSeconds? } }`.
- Client error: `{ level: "warn", service: "ClientErrors", message: "Client error captured", requestId, event: "client_error", context: { name, message, route, source } }`.

### Env vars (`.env.example` + `apps/backend/src/shared/config/index.ts`)

| Name                              | Default       | Notes                                                                |
| --------------------------------- | ------------- | -------------------------------------------------------------------- |
| `LOG_LEVEL`                       | `info`        | `debug\|info\|warn\|error`; logger reads `process.env` directly (D2) |
| `ACCESS_LOG_ENABLED`              | `true`        | `"false"` disables the access log (metrics still record)             |
| `GEMINI_CHECK_INTERVAL_MS`        | `900000`      | clamp ≥ 60000; 15-min low-frequency Gemini check                     |
| `HEALTH_PROBE_EXTERNAL`           | _(unchanged)_ | `"false"` -> external probes return false without calling the vendor |
| `METRICS_TOKEN`                   | _(none)_      | unset -> `/metrics` 404; set in Railway env to enable the surface    |
| `ALERT_EVAL_INTERVAL_MS`          | `60000`       | alert evaluator tick                                                 |
| `ALERT_ERROR_RATE_THRESHOLD`      | `0.05`        | fraction of 5xx over the window                                      |
| `ALERT_ERROR_RATE_WINDOW_SECONDS` | `300`         | error-rate window                                                    |
| `ALERT_ERROR_RATE_MIN_REQUESTS`   | `20`          | minimum sample in window before firing                               |
| `ALERT_CONFIRMATIONS`             | `2`           | consecutive failures to fire redis/gemini/tts                        |

### Module / file ownership

| Owner                                                            | Contents                                                                                                                                                                  |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared-constants/src/index.js` + `index.d.ts`          | `ROUTE_PATTERNS` additions (33-1)                                                                                                                                         |
| `apps/backend/src/shared/utils/logger.ts`                        | JSON logger, same `createLogger` API + method names (33-1)                                                                                                                |
| `apps/backend/src/shared/observability/`                         | `request-context.ts` (ALS), `redact.ts`, `metrics-registry.ts` (singleton) (33-1, 33-2)                                                                                   |
| `apps/backend/src/nest/access-log.middleware.ts`                 | access log + `metrics.recordRequest` (33-2)                                                                                                                               |
| `apps/backend/src/modules/health/`                               | `services/health.service.ts`, `services/gemini-health.monitor.ts`, `nest/health-nest.controller.ts` (`@Controller("v1")`) (33-3)                                          |
| `apps/backend/src/modules/observability/`                        | `observability.module.ts`, `metrics-nest.controller.ts` (33-4), `services/alert.service.ts` (33-5), `client-errors-nest.controller.ts` + `client-errors.schema.ts` (33-8) |
| `apps/backend/src/shared/infrastructure/cache/CacheService.ts`   | `recordCacheHit`/`recordCacheMiss` + `logger.cacheMiss(key)` (33-4)                                                                                                       |
| `apps/backend/src/nest/`                                         | `configure-app.ts` (mount order, limiter), `cors-options.ts` (`X-Request-Id`), `rate-limit.config.ts` (33-2, 33-6, 33-8)                                                  |
| `packages/shared-types/src/index.ts`                             | `NormalizedError.requestId?: string` (33-6)                                                                                                                               |
| `apps/frontend/src/shared/errors/`                               | `AppErrorBoundary.tsx`, `clientErrorCapture.ts`, `globalErrorCapture.ts`, `errorCaptureConsent.ts` (33-6)                                                                 |
| `apps/frontend/src/shared/components/ErrorScreen/`               | additive `headingLevel` + `retryLabel`, `Icon name="alert"`, `role="alert"`, story `Edge` (33-6)                                                                          |
| `apps/frontend/src/shared/components/ErrorCaptureConsentBanner/` | new shared presentational banner + story + test (33-7)                                                                                                                    |
| `apps/frontend/src/shared/components/Alert/`                     | mirror story for spine `Alert` (33-7)                                                                                                                                     |
| `apps/frontend/src/shared/layouts/AppLayout.tsx`                 | host the consent banner while `undecided` (33-7)                                                                                                                          |
| `apps/frontend/src/main.tsx`                                     | `AppErrorBoundary` wrap + install global capture once (33-6)                                                                                                              |
| `apps/frontend/src/shared/api/axiosClient.ts`                    | send/read `X-Request-Id` into `NormalizedError.requestId` (33-6)                                                                                                          |

## Stories

One commit per story, scope token `story-33-M`. The pack lands as one commit
(`docs(epic-33): add epic-33 story pack`).

| #     | Story                                                                                    | Status    | Commit |
| ----- | ---------------------------------------------------------------------------------------- | --------- | ------ |
| 33-1  | Structured JSON logger, request context, route constants                                 | completed | —      |
| 33-2  | Access-log middleware + in-process metrics registry                                      | completed | —      |
| 33-3  | Health split (`/live`, `/ready`, legacy `/health`), Gemini interval check, Railway probe | completed | —      |
| 33-4  | Metrics endpoint (`/api/v1/metrics`) + Redis cache hit/miss counters                     | completed | —      |
| 33-5  | Alerting (`AlertService`) on error-rate, Redis, Gemini/TTS failure                       | completed | —      |
| 33-6  | Frontend requestId propagation + root ErrorBoundary + global PII-safe error capture      | completed | —      |
| 33-7  | Consent banner surface (shared presentational component + host wiring)                   | completed | —      |
| 33-8  | Backend client-error capture endpoint (`POST /api/v1/client-errors`)                     | completed | —      |
| 33-9  | Console hygiene + operations/API docs truth pass                                         | completed | —      |
| 33-10 | Verification artifact & close                                                            | completed | —      |

## Acceptance criteria

- [x] **AC1** BE: all logs structured JSON with level + requestId/traceId; access-log middleware
      records method/path/status/duration/requestId. _Verify: 33-1 (logger JSON/level/redaction, ALS
      request context, `X-Request-Id` validation), 33-2 (access-log fields, exclusions, metrics
      recording), 33-9 (no `console.*` scan)._
- [x] **AC2** BE: `/live` (no deps) vs `/ready` (deps) split; health no longer bills Gemini per
      probe. **OI-10 resolution:** `/api/v1/live` = process-alive only, no deps/Gemini/TTS;
      `/api/v1/ready` = Redis ping + Prisma/DB + TTS cache path; Gemini moves to a low-frequency
      non-polled check (`GeminiHealthMonitor`); `/api/v1/health` stays a legacy alias and
      `apps/backend/railway.toml` `healthcheckPath` repoints to `/api/v1/live`. _Verify: 33-3
      (`/live` 200, `/ready` 200/503 matrix, cached Gemini + no Gemini call on any probe path,
      legacy 5-key parity, `railway.toml` line, `pr-smoke` assert)._
- [x] **AC3** FE: global ErrorBoundary renders a fallback + captures consent-gated, PII-safe client
      errors (`window.onerror`/`unhandledrejection`) with requestId. _Verify: 33-6 (fallback +
      `headingLevel="h1"`, consent default-deny incl. storage-blocked, strict scrubbed payload, no
      stack, `X-Request-Id` send/read), 33-7 (banner surface + `AppLayout` host), 33-8 (endpoint
      202 + one `client_error` line with requestId, 400 strict schema, rate-limit)._
- [x] **AC4** BE: metrics endpoint exposes request rate/errors/latency + Redis hit-rate; alerting
      wired on error-rate + Redis connectivity + Gemini/TTS failure. **Scope note:** cost-per-feature
      metrics and AI-cost alerting are Epic 34's (S-02, 2026-12-16). _Verify: 33-4 (`/metrics` auth
      matrix 404/401/200, response shape, cache hit/miss counters + added `cacheMiss` log), 33-5
      (alert transition tests, min-sample guard, 2-strike confirm, `alerts` block in snapshot)._
- [x] Close: Tier 1 + Tier 2 (both apps), verification artifact confirming the log/health/metrics
      evidence, operations docs updated (`deployment.md`, `caching-patterns.md`) and
      `apps/backend/railway.toml` `healthcheckPath` repointed to the liveness route. _Verify: 33-9,
      33-10._

## Deferrals

- `AICallLog`, `usageMetadata` parsing (P7), cost-per-feature metrics and AI-cost alerting -> epic 34
  (S-02; 33 closes first without `AICallLog`; the gateway epic owns the log and the cost surface).
- Funnel / activation capture (P9/G7) -> deferred by O3 (owner-decision item, not built here).
- Full OTel / Sentry SDK -> not v1 (known limitation recorded in the binding epic per C5; no
  `LIMITATIONS.md` exists in the tree).
- Prometheus text exposition / metrics persistence -> not v1 (in-process JSON snapshot only; resets
  on restart).
- Frontend `console.*` hygiene -> not in scope (backend `src` only; `useAutoSaveProgress.ts`
  untouched).
- Server-side feature-flag store (P10 clause 4) -> epic 34.

## Edge cases the stories must survive

**Frontend**

- **Guest:** consent banner shows identically; consent storage is per-browser; capture works for
  guests (endpoint is public).
- **Empty:** no errors -> handlers silent, no banner after a choice; no cache traffic -> `hitRate`
  is `null`.
- **Error:** the ErrorBoundary itself must not throw (plain fallback, no hooks); capture failures are
  swallowed (dedupe within 60 s, cap 5/session, `_skipRetry`) — no unhandled-rejection loop.
- **Loading:** capture is fire-and-forget and never blocks reload; consent write is synchronous.
- **Offline:** capture POST fails silently and is dropped (no queue); consent still works from
  localStorage.
- **Storage blocked:** consent read/write throws -> treated as denied; no banner.
- **StrictMode:** double-invoked render does not double-register global listeners (install once in
  `main.tsx` with a guard flag).
- **`X-Request-Id`:** `crypto.randomUUID` fallback if unavailable.
- **320 px / forced colors / reduced motion:** banner action row wraps; `Icon` (Lucide,
  `currentColor`) survives forced-colors; no animation added.

**Backend**

- **No-Redis env:** a null Redis client is treated as `ok` on `/ready` (as today) — an env without
  Redis will not fire `redis_connectivity` (cache-disabled is a config state, not a failure).
- **No-DB unit tests:** mock `redisClient`, `PrismaClient`, `GCSClient`, `GeminiService`; the Prisma
  `SELECT 1` is wrapped in a timeout race so a hung DB cannot hang `/ready`; integration tests keep
  `describe.skipIf(!db.available)`.
- **Timers / fake timers:** `GeminiHealthMonitor` and `AlertService` intervals are cleared in
  `onModuleDestroy`, timers `unref()`'d, tests use fake timers; no `setInterval` in
  `modules/activity` (existing test asserts none).
- **Log injection:** `X-Request-Id` validated `^[A-Za-z0-9._-]{8,64}$`; messages JSON-encoded
  (newlines escaped); no bodies/headers/cookies/query strings logged.
- **Alert flapping:** min-sample guard (`ALERT_ERROR_RATE_MIN_REQUESTS`) + confirmation count
  (`ALERT_CONFIRMATIONS`) + transition-only logging prevent noisy fires and log spam.
- **Access-log exclusions:** probes (`/live`, `/ready`, `/health`), `/api-docs*`, `/favicon.ico` are
  excluded from the log and request metrics — a 503 `/ready` never fires the error-rate alert.
- **Client-error flood:** rate-limited 30/min/IP; strict schema + length caps bound line size.
- **Logger import cycle:** the logger reads `process.env.LOG_LEVEL` itself and must not import
  `shared/config`; existing `createLogger` test mocks keep working.
- **`services.gemini` before first interval check:** `false` by design (boolean contract holds).
- **Metrics memory:** fixed histogram + 15-bucket ring buffer -> O(1); snapshot is cheap.

## Verification (at close)

Measured 2026-12-18 on `epic-33-observability-hardening` at pre-close HEAD `3b659ced` + the close
commit on `epic-33-observability-hardening` (PR #80 HEAD), after the code-review fixes were folded —
the full evidence table is
[`verification-artifact-33-10.md`](verification-artifact-33-10.md).

| Gate   | Command                                                                                                                     | Result                                                                                                                                                     |
| ------ | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tier 1 | `npm run format:check:changed`                                                                                              | PASS (exit 0 — every changed file formatted)                                                                                                               |
| Tier 1 | `npm run lint`                                                                                                              | PASS (exit 0 — frontend 0 errors / 30 pre-existing warnings; backend clean)                                                                                |
| Tier 1 | `npm run lint:css --workspace=@mandarin/frontend`                                                                           | PASS (exit 0 — 0 errors / 6 pre-existing warnings in `SandhiDrill.css`)                                                                                    |
| Tier 1 | `npm run build`                                                                                                             | PASS (exit 0 — backend tsc + shared-utils tsc + frontend built)                                                                                            |
| Tier 1 | `npm test`                                                                                                                  | PASS (exit 0 — changed scope: backend 1 file / 8 tests, frontend 9 files / 74 tests, shared-constants 6 files / 44 tests, shared-utils 3 files / 82 tests) |
| Tier 1 | `npm run check:commit-message`                                                                                              | PASS (`commit messages: 11 checked · 0 findings · 2 warnings`)                                                                                             |
| Tier 2 | `npm run test:full`                                                                                                         | PASS (exit 0 — backend 131 files / 1400 tests; frontend 189 files / 1451 tests)                                                                            |
| Tier 2 | `npm run test-storybook --workspace=@mandarin/frontend`                                                                     | PASS (43 files / 168 tests)                                                                                                                                |
| Tier 2 | `npm run check:registry-stories`                                                                                            | PASS (`All 42 shared component(s) PASS the storybook contract`)                                                                                            |
| Tier 2 | `npm run check:module-boundaries`                                                                                           | PASS (0 violations, naming guard clean)                                                                                                                    |
| Tier 2 | `npm run check:page-inventory`                                                                                              | PASS (`23 entries (21 conforms, 2 diverges)`)                                                                                                              |
| Tier 2 | `npm run design:lint`                                                                                                       | PASS (`0 errors, 0 warnings, 0 infos`)                                                                                                                     |
| Tier 2 | `npm run typecheck --workspace=@mandarin/backend`                                                                           | PASS (exit 0)                                                                                                                                              |
| Tier 2 | Gate 11 — frontend-audit                                                                                                    | PASS (Parts 1–4; 3 LOW findings — F1/F2 fixed in this close commit, F3 advisory note below)                                                                |
| Tier 2 | Gate 12 — backend-audit                                                                                                     | PASS after fixes (rules 1–8 PASS; rule 9 doc-truth FAIL on 3 findings → fixed in this close commit)                                                        |
| Tier 2 | `npm run check:doc-links`                                                                                                   | PASS (`127 current · 127 baseline · 0 new · 0 stale · 757 scanned · ok`)                                                                                   |
| Tier 2 | `npm run check:design-parity`                                                                                               | PASS (45 token/var pairs)                                                                                                                                  |
| Tier 2 | `npm run check:spine-parity`                                                                                                | PASS (91 canonical, 2 override, 48 domain)                                                                                                                 |
| Tier 2 | `npm run check:class-catalog`                                                                                               | PASS (160 classes)                                                                                                                                         |
| Tier 2 | `npm run check:load`                                                                                                        | PASS (always-on 17,722 B; worst path 37,031 B)                                                                                                             |
| Tier 2 | `npm run check:solar-parity`                                                                                                | PASS (25/25 gate coverage)                                                                                                                                 |
| Tier 2 | `npm run check:closure`                                                                                                     | PASS (0 genuinely dangling)                                                                                                                                |
| Tier 2 | `npm run check:dead-css`                                                                                                    | PASS (695 classes defined, 0 missing)                                                                                                                      |
| Tier 2 | `npm run validate:grammar-content` / `validate:chengyu-content`                                                             | PASS (21 grammar patterns, 55 idioms)                                                                                                                      |
| Tier 2 | `npm run generate:system-map` → `npm run check:system-map`                                                                  | PASS after regeneration (`docs/README.md` + `docs/coverage.md` match sources; design.md 20/20 modules)                                                     |
| Tier 2 | `npm run epic:close -- --check --epic 33`                                                                                   | PASS (0 findings)                                                                                                                                          |
| Tier 2 | `cd apps/backend && npx vitest run src/modules/goal-router/__tests__/goal-router-openapi.test.ts src/modules/observability` | PASS — 7 files / 81 tests (re-measured 2026-12-18)                                                                                                         |
| Tier 2 | `cd apps/frontend && npx vitest run src/shared/layouts src/shared/errors --project='!storybook'`                            | PASS — 6 files / 48 tests                                                                                                                                  |

### Close notes — truth-check & surface table

**Audit fixes landed in this close commit:**

- **Gate 11 — frontend-audit (Parts 1–4 PASS; 3 LOW findings):** F1 `setConsentStatus` now returns
  boolean success (`errorCaptureConsent.ts`) and `AppLayout.tsx` sets the effective state on Allow
  (write throw/silent drop → `denied`), with tests in `errorCaptureConsent.test.ts` +
  `AppLayout.test.tsx`; F2 resolved by the code-review fix below — the code reviewer flagged
  `withAppLayoutBeforeEach` and the seeded `withAppLayout` decorator as dead (zero consumers), so
  `.storybook/decorators/{withAppLayout.tsx,index.ts}` were restored byte-identical to
  `origin/main` (no seed side effect, no unused helper) and `AppLayout.stories.tsx` keeps its own
  local `beforeEach` seed; F3 DESIGN.md registry-row advisory recorded below.
- **Gate 12 — backend-audit (rules 1–8 PASS; rule 9 doc-truth FAIL → PASS after fixes):**
  `apps/backend/src/shared/docs/openapi.yaml` header 19 → 20 modules with `activity` added, pinned by
  `goal-router-openapi.test.ts` ("20 backend modules" + `activity`); `docs/architecture.md`
  "Current modules (18)" → 20 (`activity`, `observability`) plus the state-pattern lines corrected
  to the measured Zustand + `AuthContext` shape (root `README.md` state line matched);
  `apps/backend/docs/api/env.md` + `docs/guides/getting-started/environment-setup.md` list the 10
  Epic 33 env vars; `story-33-9.md` notes updated — its 33-9 findings were fixed in this close.
- **System map:** `npm run generate:system-map` regenerated `docs/README.md` + `docs/coverage.md`
  (`apps/backend/docs/design.md` declares 20/20 modules; `observability` added to `covers:` + the
  module tree).
- **Coverage truth-check (code-review fix, folded in the same commit set):** the system-map generator
  now attributes the observability OpenAPI docs (`/v1/metrics`, `/v1/client-errors`) to the
  `observability` module via `OPENAPI_MODULE_SLUG_ALIASES` in `scripts/generate-system-map.mjs`, so
  the regenerated `docs/coverage.md` row reads
  `| observability | ✅ | apps/backend/src/shared/docs/openapi.yaml | documented | — | module-boundaries |`
  (no longer "no API spec").

**Code-review fixes folded (2026-12-18):** the code reviewer rejected the close with 8 findings
(2 MEDIUM + 6 LOW); all were fixed and folded into their story commits via autosquash (story SHAs
`d2b493c7` … `3b659ced` + the close commit on top; tree identical after the rewrite, 0 conflicts).
Re-measured at the close commit on `epic-33-observability-hardening` (PR #80 HEAD): backend
`test:full` 131 files / **1400 tests** (+3 logger tests).

- **MEDIUM — invalid `LOG_LEVEL` emitted plain-text stderr:** `apps/backend/src/shared/utils/logger.ts`
  now writes a JSON `warn` record (`service: "Logger"`, value capped at 64 chars and JSON-escaped
  — no log injection, `fallback: "info"`) and falls back to `info`; 3 new tests in
  `logger.test.ts` (structured record, newline escaping, 64-char cap).
- **MEDIUM — `docs/coverage.md` claimed `observability` had no API spec:** fixed via
  `OPENAPI_MODULE_SLUG_ALIASES` (`metrics`/`client-errors` → `observability`) in
  `scripts/generate-system-map.mjs` and a regenerated coverage row (see Coverage truth-check above).
- **LOW — unused exports de-exported:** `STATUS_CLASSES` (`metrics-registry.ts`), `LOG_LEVELS`
  (`log-level.ts`), `ClientErrorSource` (`client-errors.schema.ts`), `extractBearerToken`
  (`metrics-nest.controller.ts`); status-class counts now derive from `STATUS_CLASSES`.
- **LOW — `POST /v1/client-errors` 429 schema mismatch:** `openapi.yaml` documents `RateLimitError`
  `{ error, code }` matching the limiter body; `client-errors-openapi.test.ts` updated (5 tests).
- **LOW — `ClientErrorPayload` was an `interface`:** changed to a `type` in
  `apps/frontend/src/shared/errors/clientErrorCapture.ts`.
- **LOW — dead `withAppLayoutBeforeEach` helper:** dropped;
  `.storybook/decorators/{withAppLayout.tsx,index.ts}` restored byte-identical to `origin/main`;
  `AppLayout.stories.tsx` keeps its own local `beforeEach` seed.
- **LOW — artifact path typo (`story-33-3.md`):** `health.module.ts` →
  `modules/health/nest/health.module.ts`.
- **LOW — artifact path typo (`verification-artifact-33-10.md`, Story 33-5 row):**
  `observability-alerts.test.ts` → `apps/backend/src/shared/config/__tests__/observability-alerts.test.ts`.

**Surface table (re-opened by name):**

- `docs/architecture.md` — modules list 18 → 20 fixed; state pattern corrected; health/metrics
  claims verified (33-9). Verified current.
- `README.md` — state-pattern line corrected to Zustand; Useful Commands diffed against
  `package.json` (all present); endpoints/tech-stack claims verified. Verified current.
- `apps/frontend/README.md` — features and endpoints re-read; no count claim; its linked
  state-management guide (`docs/guides/conventions/state-management.md`) is stale — open item below.
  Verified current for its own claims.
- `apps/backend/README.md` — endpoint table is a selected subset; `/api/v1/health` row still true;
  no module count asserted. Verified current.
- `docs/knowledge-base/` — re-opened; no Epic 33 article required (the durable practice lives in the
  operations guides below; no >3h struggle extract). Verified current.
- `docs/guides/` — `operations/deployment.md`, `operations/caching-patterns.md`,
  `operations/secret-inventory.md`, `operations/env-isolation.md` verified current from 33-9;
  `getting-started/environment-setup.md` updated in this close (10 Epic 33 vars + the stale
  `/api/v1/health` `.cache` example → `{ "redis": { "connected": true } }`); `design/spine-usage.md`
  updated in 33-7.
- `docs/coverage.md` + `docs/README.md` — regenerated from the leaves via the system map.
- Epic + story docs — closed: this README (status completed, ACs ticked, Verification table),
  `story-33-1.md` … `story-33-10.md` all `completed` with ticked ACs; `story-33-9.md` limitations
  amended to record the 33-10 fixes; planning epic `epic-status: completed` + close banner;
  `epics-25-49.md` row 33 completed + dated.
- `.github/` — only `.github/component-registry.json` changed during the epic (`ErrorScreen` states
  `error, edge`; `ErrorCaptureConsentBanner` + `Alert` rows) — registry counts match
  `check:registry-stories` (49 entries · 42 shared family). No `.github/` rule file changed.

**Open-item notes:**

- **(a) Carry-forward — Epic 32's scheduled retention trigger:** Epic 32's deferred "Scheduled
  retention trigger (cron/ops runner) → epic 33" is NOT in the binding Epic 33 scope (no story or AC
  owns it). Recorded as a truth-check / carry-forward note; the receiver is **Epic 34** (its file
  was not edited here — `epic-34.md` is a binding consumer epic).
- **(b) `METRICS_TOKEN` provisioning:** an ops step — the surface stays 404 by design until the
  token is set in the Railway environment (no default secret).
- **(c) F3 — DESIGN.md advisory:** `DESIGN.md` omits the `ErrorCaptureConsentBanner` / `Alert`
  registry rows; `component-registry.json` + `docs/guides/design/spine-usage.md` are the truth and
  DESIGN.md already omits other registry rows (pre-existing pattern) — recorded, no edit.
- **(d) Stale guides flagged (not fixed):** `docs/guides/conventions/state-management.md` and
  `docs/guides/setup/frontend-development.md` still describe Context + `useReducer` and a
  `src/context/` layout that no longer exists (measured: Zustand stores + `AuthContext` only).
  Larger guide rewrites — left for a follow-up docs pass rather than this close.

## Design note (UI epics only)

Source: UIUX design deliverable, User Preview Gate **adopted 2026-12-17** (the user's standing
instruction: use the recommendation). Every proposed resolution D-1…D-6 is decided as follows:

- **D-1 (closed-set story states) — adopted:** `ErrorCaptureConsentBanner` states `["default", "edge"]`;
  `ErrorScreen` states `["error", "edge"]` (new `Edge` export). `granted`/`denied` are host states
  (banner absent), proven in `AppLayout` tests, not component story exports.
- **D-2 (buttons below the Alert) — adopted:** `Alert` children hold body text only; the two `Button`s
  sit in a sibling action row (`flex flex-wrap gap-sm`). No Alert `action`, no `onDismiss`, no spine
  change.
- **D-3 (additive `retryLabel`) — adopted:** `ErrorScreen` gains `retryLabel?: string` (default
  `"Try Again"`, pairs with `onRetry`); `AppErrorBoundary` passes `retryLabel="Reload page"`.
- **D-4 (`Icon` replaces `⚠️`) — adopted:** `<Icon name="alert" size={24} aria-hidden className="text-error" />`
  (decorative; message/title carry the label). The undefined `error-screen__icon` wrapper class is
  removed. No new icon name.
- **D-5 (state ownership) — adopted:** `ErrorCaptureConsentBanner` props stay `{ onAllow, onDecline }`;
  `AppLayout` owns `getConsentStatus()` and renders the banner only while `undecided`.
- **D-6 (`Alert` registry mirror) — adopted:** `Alert` is imported directly from
  `@coji831/spine-react` at the call site (never re-exported through the barrel) **and** gets a
  registry mirror row + `apps/frontend/src/shared/components/Alert/Alert.stories.tsx`
  (`["variant-catalog"]`).
- Also adopted: `PageShell` in the fallback passes `as="main"`; `role="alert"` on the `ErrorScreen`
  message block; brief copy for the ErrorScreen fallback; "Allow error reports" as
  `variant="primary"`; `ErrorScreen` additive `headingLevel?: "h1" | "h2"` (default `"h2"`).

### Surface 1 — Global ErrorBoundary fallback screen

Archetype `empty` (620 px, single centred message + one way out), rendered by `AppErrorBoundary`
outside `AppLayout` (no chrome). Not a routed page — **no `page-inventory.json` row, no page story**
(`check:page-inventory` stays at 23 entries).

| Component     | Tier   | States                                                                                                                                                                                                                                      | Where                                 |
| ------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `PageShell`   | detail | `default` (archetype `empty`, `as="main"`); `edge` (320 px reflow); interaction states n/a; guest identical                                                                                                                                 | registry · `shared/components`        |
| `PageStack`   | detail | `default` (`size="default"`); `edge` n/a; interaction states n/a                                                                                                                                                                            | registry · `shared/components`        |
| `ErrorScreen` | detail | `default`/`error` (title + message + one retry action); `edge` (`headingLevel="h1"`, 320 px, long message, `retryLabel="Reload page"`); hover/focus-visible/active inherited from its `Button`; disabled/loading/empty n/a; guest identical | registry (states `["error", "edge"]`) |
| `Button`      | detail | `default`, `hover`, `focus-visible`, `active`; disabled/loading/empty/error n/a                                                                                                                                                             | registry · inside `ErrorScreen`       |
| `Icon`        | detail | `decorative` (`aria-hidden`); `edge` forced-colors active (Lucide stroke, `currentColor`)                                                                                                                                                   | registry · replaces `⚠️`              |

Host (no registry row, no story — `HubErrorBoundary` precedent): `AppErrorBoundary`
(`shared/errors/AppErrorBoundary.tsx`) — `getDerivedStateFromError` + `componentDidCatch`; fallback
`PageShell archetype="empty" as="main"` -> `PageStack size="default"` -> `ErrorScreen headingLevel="h1" retryLabel="Reload page" onRetry={() => window.location.reload()}`;
no router, no hooks. Host states: `error`, `default`, `guest` identical, `offline` copy stays
generic, `edge` (fallback never throws, capture failures swallowed, StrictMode install-once).

**Copy:** title "Something went wrong" · message "Something went wrong while showing this page.
Reloading usually fixes it." · button "Reload page".

**A11y:** exactly one `h1` via `headingLevel="h1"` (default stays `"h2"` for in-section usages);
`role="alert"` on the `ErrorScreen` message block (announces on mount without moving focus, SC
4.1.3); single native `<button type="button">`; no programmatic focus move; spine focus ring;
`Button size="md"` (48 px ≥ 44 px floor); forced-colors safe; no animation; 320 px reflow.

### Surface 2 — Error-capture consent banner

Inline status block hosted in `AppLayout` (below `AppTopBar`, above `<main className="app-content">`,
inside `.app-main`), rendered only while consent is `undecided`. No page-inventory row. Guest and
authenticated identical (storage is per-browser).

| Component                             | Tier   | States                                                                                                                                                                                                                                                                                                | Where                                                               |
| ------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `ErrorCaptureConsentBanner` **(NEW)** | detail | `default` (undecided -> banner visible); `edge` (320 px wrap, long copy); hover/focus-visible/active inherited from its `Button`s; disabled/loading/empty/error n/a; host-owned `undecided` -> `granted` (unmounted, capture active) / `denied` (unmounted, capture off permanently); guest identical | NEW · registry row · `shared/components/ErrorCaptureConsentBanner/` |
| `Alert` (spine)                       | detail | `default` (`tone="info"` -> `role="status"`, `aria-live="polite"`, decorative info icon, title + body); interaction states n/a (no `action`, no `onDismiss`); `edge` 320 px wrap                                                                                                                      | `@coji831/spine-react` · new mirror row + story (`variant-catalog`) |
| `Button` — "Allow error reports"      | detail | `default`, `hover`, `focus-visible`, `active`; disabled/loading/empty/error n/a; `edge` wraps to own row                                                                                                                                                                                              | registry · `variant="primary" size="md"`                            |
| `Button` — "No thanks"                | detail | `default`, `hover`, `focus-visible`, `active`; disabled/loading/empty/error n/a; `edge` wraps                                                                                                                                                                                                         | registry · `variant="ghost" size="md"`                              |

Host (not a component story): `AppLayout` reads `getConsentStatus()` — `undecided` renders the
banner (`onAllow`/`onDecline` write the consent key), `granted`/`denied` omit it; storage throw ->
denied, no banner. Existing `AppLayout` tests/stories seed `mandarin:error-capture-consent:v1 = "denied"`.

**Copy:** title "Help improve PinyinPal" · body "Share anonymous crash details (error type, page,
request ID) so we can fix problems faster. No account details or text you type are ever included." ·
buttons "Allow error reports" (primary) · "No thanks" (ghost).

**A11y:** spine `Alert tone="info"` supplies `role="status"` + `aria-live="polite"` (polite, no
focus move); two native buttons in DOM order Allow -> No thanks; no focus trap; no Escape/hidden
dismiss (explicit choice only, default remains deny); both buttons `size="md"` (48 px); action row
`flex flex-wrap gap-sm` wraps at 320 px; forced-colors safe (border + text, not tint alone); no
animation.

### New / changed registry items

- **New:** `ErrorCaptureConsentBanner` — `shared/components`, story
  `apps/frontend/src/shared/components/ErrorCaptureConsentBanner/ErrorCaptureConsentBanner.stories.tsx`,
  states `["default", "edge"]`, unit test beside it.
- **New (mirror):** `Alert` — `@coji831/spine-react`, story
  `apps/frontend/src/shared/components/Alert/Alert.stories.tsx`, states `["variant-catalog"]`.
- **Changed:** `ErrorScreen` — additive `headingLevel?: "h1" | "h2"` (default `"h2"`) and
  `retryLabel?: string` (default `"Try Again"`), `Icon name="alert"`, `role="alert"` on the message
  block, states `["error", "edge"]`, first unit test.
- **Not new:** spine `Alert` is imported directly from `@coji831/spine-react`; no new generic
  component, no new token, no new CSS file.
