---
purpose: "Story 33-5 — AlertService: in-repo transition-only evaluator on error-rate, Redis connectivity, Gemini and TTS failure"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 33-5: Alerting (`AlertService`) on Error-Rate, Redis, Gemini & TTS Failure

**Status:** completed

## Requirement

**As an** operator, **I want** an in-repo alert evaluator that fires once per state transition on
four signals and exposes its state in `/metrics`, **so that** error-rate, Redis, Gemini and TTS
failures are surfaced without a third-party alert vendor.

### Acceptance criteria

- [x] `modules/observability/services/alert.service.ts` — `OnApplicationBootstrap` +
      `OnModuleDestroy`, interval `ALERT_EVAL_INTERVAL_MS` (default `60000`), four signals per tick:
      `error_rate` (5xx/total over `ALERT_ERROR_RATE_WINDOW_SECONDS` default 300, threshold
      `ALERT_ERROR_RATE_THRESHOLD` default 0.05, min sample `ALERT_ERROR_RATE_MIN_REQUESTS` default
      20), `redis_connectivity` (live ping; `ALERT_CONFIRMATIONS` default 2 consecutive failures to
      fire, 1 success to resolve), `gemini_failure` (Gemini monitor last `ok === false`),
      `tts_failure` (live ttsCache probe at eval time). _Verify: `alert.service.test.ts`._
- [x] Per-signal state machine `ok -> firing -> ok`; one `event: "alert"` log line per transition
      only (no repeat while firing); severity: redis `critical` (level error), others `warning`
      (level warn); context
      `{ alert, severity, state: "firing" | "resolved", value, threshold, windowSeconds? }`.
      _Verify: fake-timer transition tests — below threshold silent, breach fires once, sustained no
      repeat, resolve line, min-sample guard, 2-strike confirm._
- [x] Registered in `ObservabilityModule`; alert status injected into the `/metrics` `alerts` block;
      config + `.env.example` add the five `ALERT_*` vars; openapi note. _Verify:
      `metrics-nest.controller.test.ts` `alerts` block + config test._

### Rules

- "Wired" means: timer starts on Nest bootstrap, evaluates on interval, emits transition log lines,
  state visible in `/metrics` — no pager, no vendor (non-goal).
- Timers are cleared in `onModuleDestroy`; tests use fake timers; no `setInterval` in
  `modules/activity`.
- `redis_connectivity` treats a null Redis client ("no client configured") as ok — a Redis-less env
  is a config state, not a failure (no false fire).
- Min-sample guard + confirmation count prevent flapping; transition-only logging prevents log spam.
- No AI-cost alerting, no cost-per-feature metrics — Epic 34 (S-02).

## Verification

| Command                                                                                                                     | Result                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                                           | Pass — 0 errors                                                                                                                           |
| `npm run lint`                                                                                                              | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                       |
| `npm test` (changed)                                                                                                        | Pass — backend 71 files / 773 tests, shared-constants 6 files / 44 tests, shared-utils 3 files / 82 tests; frontend no changed test files |
| `cd apps/backend && npx vitest run src/modules/observability src/modules/health src/nest src/shared/config`                 | Pass — 20 files / 189 tests                                                                                                               |
| `cd apps/backend && npx vitest run src/modules/observability src/modules/health src/shared/config src/shared/observability` | Pass — 16 files / 176 tests (includes the new `getRequestWindowStats` registry tests)                                                     |
| `npm run format:check:changed` (`npx prettier --write` on touched files)                                                    | Pass — 15 changed files vs HEAD, 14 checked, 1 skipped as unknown (`.env.example`); every checked file formatted                          |
| `npm run build`                                                                                                             | Pass — backend `tsc -p tsconfig.build.json`, frontend `tsc -b && vite build`                                                              |
| `npm run check:module-boundaries`                                                                                           | Pass — 0 violations, naming guard clean                                                                                                   |

## Status

- Commits: `feat(story-33-5): alert evaluator on error-rate, redis, gemini, tts` —
  `modules/observability/services/alert.service.ts` (interval evaluator + `ok -> firing -> ok` state
  machine, four signals, transition-only `event: "alert"` lines, `getStatus()`), registered in
  `modules/observability/observability.module.ts` (imports `HealthModule`; `HealthModule` exports
  `HealthService` + `GeminiHealthMonitor` for Nest DI); `nest/metrics-nest.controller.ts` composes
  the `alerts` block into the `/metrics` snapshot; additive
  `getRequestWindowStats(windowSeconds)` in `shared/observability/metrics-registry.ts` (backs the
  configurable `ALERT_ERROR_RATE_WINDOW_SECONDS` window without changing the fixed 300 s snapshot
  `errorRate`); `config.observability.alert*` parsers + `.env.example` for the five `ALERT_*` vars;
  `shared/docs/openapi.yaml` `MetricsResponse.alerts`; alert service / config / metrics controller /
  module wiring / openapi / registry tests.
- Not done / limitations: AI-cost alerting is Epic 34's (S-02); the operations monitoring docs land
  in 33-9. Alert state is in-process (resets on restart); JSON log lines only — no pager or vendor
  integration. The error-rate window is read from one-minute ring buckets (granularity 60 s, max
  900 s = the 15-bucket ring). `gemini_failure` reads the cached monitor's `ok` flag, which is
  `false` before the first check lands, so two ticks without a landed check will fire. No
  `console.*` in backend `src`; no Prisma/schema changes.
