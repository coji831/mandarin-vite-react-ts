---
purpose: "Story 33-5 — AlertService: in-repo transition-only evaluator on error-rate, Redis connectivity, Gemini and TTS failure"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-5: Alerting (`AlertService`) on Error-Rate, Redis, Gemini & TTS Failure

**Status:** planned

## Requirement

**As an** operator, **I want** an in-repo alert evaluator that fires once per state transition on
four signals and exposes its state in `/metrics`, **so that** error-rate, Redis, Gemini and TTS
failures are surfaced without a third-party alert vendor.

### Acceptance criteria

- [ ] `modules/observability/services/alert.service.ts` — `OnApplicationBootstrap` +
      `OnModuleDestroy`, interval `ALERT_EVAL_INTERVAL_MS` (default `60000`), four signals per tick:
      `error_rate` (5xx/total over `ALERT_ERROR_RATE_WINDOW_SECONDS` default 300, threshold
      `ALERT_ERROR_RATE_THRESHOLD` default 0.05, min sample `ALERT_ERROR_RATE_MIN_REQUESTS` default
      20), `redis_connectivity` (live ping; `ALERT_CONFIRMATIONS` default 2 consecutive failures to
      fire, 1 success to resolve), `gemini_failure` (Gemini monitor last `ok === false`),
      `tts_failure` (live ttsCache probe at eval time). _Verify: `alert.service.test.ts`._
- [ ] Per-signal state machine `ok -> firing -> ok`; one `event: "alert"` log line per transition
      only (no repeat while firing); severity: redis `critical` (level error), others `warning`
      (level warn); context
      `{ alert, severity, state: "firing" | "resolved", value, threshold, windowSeconds? }`.
      _Verify: fake-timer transition tests — below threshold silent, breach fires once, sustained no
      repeat, resolve line, min-sample guard, 2-strike confirm._
- [ ] Registered in `ObservabilityModule`; alert status injected into the `/metrics` `alerts` block;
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

| Command                                           | Result       |
| ------------------------------------------------- | ------------ |
| `npm run typecheck --workspace=@mandarin/backend` | TBD at close |
| `npm run lint`                                    | TBD at close |
| `npm test` (changed)                              | TBD at close |
| `npx prettier --check` on touched files           | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: AI-cost alerting is Epic 34's (S-02); the operations monitoring docs land
  in 33-9.
