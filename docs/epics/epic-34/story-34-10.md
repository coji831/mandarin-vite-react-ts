---
purpose: "Story 34-10 — cost-per-feature aggregation, AI-cost alert thresholds and the bearer-guarded GET /api/v1/ai/cost route with OpenAPI"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-10: Cost-Per-Feature, AI-Cost Alerts & `GET /api/v1/ai/cost`

**Status:** completed

## Requirement

**As a** backend engineer (operator), **I want** cost per surface, alert thresholds and today's guest
spend on 34's own surface, **so that** spend is visible and alerts fire before the breaker trips.

The surface is 34's own route (moved from Epic 33 — S-02); 33's `/v1/metrics` is not modified (D12).

### Acceptance criteria

- [x] `modules/ai/services/ai-cost.service.ts` `AICostService.snapshot({ days })` → `AICostSnapshot`
      (README's Cost-surface shape: `today`, `window`, `bySurface`, `totals`, `alerts`, `outcomes`),
      aggregating `AICallLog` by `surface` (calls, tokens, `costMicros`, fallbackRate,
      schemaValidRate, avgLatencyMs), all queries `createdAt`-bounded. _Verify: aggregation unit tests
      on fixture rows (exact per-surface cost, rates, fallback/schema rates)._
- [x] `AICostAlertService`: interval `AI_COST_ALERT_INTERVAL_MS` (default `300000`, clamp ≥ 60000,
      unref'd, cleared on destroy) with `ai_guest_spend_alert` (today's `guestspend` ≥ 80 % of the
      breaker) and `ai_feature_spend_spike` (a surface's last-24 h cost ≥ 2× its trailing 7-day daily
      mean; zero-history surfaces skipped), transition-only `logger.event("warn"|"error", "alert", "alert firing", { alert, severity, state, valueUsd, thresholdUsd, surface? })`.
      _Verify: alert unit tests (thresholds, transition-only, zero-history skip, fake timers, destroy
      clears interval)._
- [x] `AICostNestController` `@Controller("v1/ai")` `@Get("cost")` (literal pinned to
      `ROUTE_PATTERNS.aiCost`; `days` default 30, clamp 1–180), guarded by a new
      `nest/guards/metrics-token.guard.ts` with `/v1/metrics` semantics: `METRICS_TOKEN` unset → 404,
      wrong bearer → 401 `{"code":"METRICS_UNAUTHORIZED"}`. _Verify: controller auth matrix
      (404/401/200) + shape test._
- [x] `apps/backend/src/shared/docs/openapi.yaml` gains the `GET /api/v1/ai/cost` path + schemas and a
      module-local contract test (`path key === ROUTE_PATTERNS.aiCost`). _Verify: OpenAPI contract
      test._

### Rules

- 33's `/v1/metrics`, `metrics-nest.controller.ts` and `AlertService` are untouched; the AI-cost
  alert lines use the same alert log shape but are **not** wired into `AlertService`.
- Ledger / flag service unavailable → the snapshot still returns with `alerts: []`; no rows →
  zeroed totals, empty `bySurface`, `avgLatencyMs: 0`; `days` out of range is clamped.
- No `console.*`; `AI_COST_ALERT_INTERVAL_MS` is added here (`.env.example` +
  `shared/config/index.ts`) — the only env var this story adds.

## Verification

| Command                                                                                           | Result                                                                                                    |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/ai src/modules/observability`                      | Pass — 28 files / 260 tests (incl. cost service, alert service, controller auth matrix, OpenAPI contract) |
| `npm run test:full --workspace=@mandarin/backend`                                                 | Pass — 161 files / 1650 tests                                                                             |
| `npm run typecheck --workspace=@mandarin/backend`                                                 | Pass — 0 errors                                                                                           |
| `npm run check:doc-links`                                                                         | Pass — 127 current / 127 baseline · 0 new · 0 stale                                                       |
| `npm run check:module-boundaries`                                                                 | Pass — 0 violations, naming guard clean                                                                   |
| `npm run lint`                                                                                    | Pass — 0 errors (30 pre-existing frontend warnings)                                                       |
| `npm run build`                                                                                   | Pass — all workspaces built                                                                               |
| `npm run format:check:changed`                                                                    | Pass — 21 checked, every changed file formatted                                                           |
| `cd apps/backend && npx vitest run src/modules/goal-router/__tests__/goal-router-openapi.test.ts` | Pass — 8 tests (header counts updated to 64 route paths / 21 modules)                                     |

## Status

- Commits: `AICostAlertService` (interval `AI_COST_ALERT_INTERVAL_MS` via `config.ai.costAlertIntervalMs`,
  default 300000, clamp ≥ 60000, unref'd, cleared on destroy; `ai_guest_spend_alert` at
  `ai.alerts.guestSpendAlertPct` % of `ai.cost.guestDailyBreakerUsd` — warning below the cap,
  critical at/above it; `ai_feature_spend_spike` at
  `ai.alerts.featureSpendSpikeMultiplier` × the trailing 7-day daily mean of the 7 days before the
  last 24 h, zero-history/zero-mean surfaces skipped; transition-only `logger.event` lines with the
  33 alert shape, not wired into `AlertService`; `ai.alerts.enabled` kill switch; `getActiveAlerts`);
  `AICostService.snapshot({ days })` + `buildCostBreakdown` (repository `aggregateBySurface`
  `createdAt`-bounded GROUP BY surface; exact per-surface/totals rates and avgLatencyMs; `today`
  from `guestspend:<date>` + breaker status; `outcomes` from `RagMetricsService`; degradation to
  zeroed costs / `alerts: []` on failure); `AICostNestController` `@Controller("v1/ai")`
  `@Get("cost")` pinned to `ROUTE_PATTERNS.aiCost` with `days` default 30 / clamp 1–180 and
  `MetricsTokenGuard` (`METRICS_TOKEN` unset → 404 `Failed to get AI cost`, wrong/missing bearer →
  401 `METRICS_UNAUTHORIZED`, timing-safe digest compare); `AiModule` registers the controller,
  services, guard and `METRICS_TOKEN_CONFIG`; OpenAPI `/v1/ai/cost` path + `AICostSnapshot` /
  `AICostBySurface` / `AICostAlert` schemas + header counts (64 paths / 21 modules) and API docs
  updated; `AI_COST_ALERT_INTERVAL_MS` added to `.env.example`, `shared/config` and `env.md`;
  tests for aggregation, alerts (incl. fake timers/unref/destroy), auth matrix, OpenAPI contract
  and config parsing.
- Deviations: the trailing 7-day baseline is the 7 days immediately before the last 24 h (disjoint
  windows); `ai_feature_spend_spike` severity is `warning` and `ai_guest_spend_alert` escalates to
  `critical` once the breaker cap is reached; the guard's 404 body message is `Failed to get AI
cost`; the goal-router OpenAPI header-count test was updated to the new truthful 64/21 counts.
- Not done / limitations: the cost surface is JSON only (no Prometheus text, no persistence — not
  v1); the admin console is epic 48; retention evidence is 34-11 / 34-12.
