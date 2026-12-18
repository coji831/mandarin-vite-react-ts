---
purpose: "Story 34-10 — cost-per-feature aggregation, AI-cost alert thresholds and the bearer-guarded GET /api/v1/ai/cost route with OpenAPI"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-10: Cost-Per-Feature, AI-Cost Alerts & `GET /api/v1/ai/cost`

**Status:** planned

## Requirement

**As a** backend engineer (operator), **I want** cost per surface, alert thresholds and today's guest
spend on 34's own surface, **so that** spend is visible and alerts fire before the breaker trips.

The surface is 34's own route (moved from Epic 33 — S-02); 33's `/v1/metrics` is not modified (D12).

### Acceptance criteria

- [ ] `modules/ai/services/ai-cost.service.ts` `AICostService.snapshot({ days })` → `AICostSnapshot`
      (README's Cost-surface shape: `today`, `window`, `bySurface`, `totals`, `alerts`, `outcomes`),
      aggregating `AICallLog` by `surface` (calls, tokens, `costMicros`, fallbackRate,
      schemaValidRate, avgLatencyMs), all queries `createdAt`-bounded. _Verify: aggregation unit tests
      on fixture rows (exact per-surface cost, rates, fallback/schema rates)._
- [ ] `AICostAlertService`: interval `AI_COST_ALERT_INTERVAL_MS` (default `300000`, clamp ≥ 60000,
      unref'd, cleared on destroy) with `ai_guest_spend_alert` (today's `guestspend` ≥ 80 % of the
      breaker) and `ai_feature_spend_spike` (a surface's last-24 h cost ≥ 2× its trailing 7-day daily
      mean; zero-history surfaces skipped), transition-only `logger.event("warn"|"error", "alert", "alert firing", { alert, severity, state, valueUsd, thresholdUsd, surface? })`.
      _Verify: alert unit tests (thresholds, transition-only, zero-history skip, fake timers, destroy
      clears interval)._
- [ ] `AICostNestController` `@Controller("v1/ai")` `@Get("cost")` (literal pinned to
      `ROUTE_PATTERNS.aiCost`; `days` default 30, clamp 1–180), guarded by a new
      `nest/guards/metrics-token.guard.ts` with `/v1/metrics` semantics: `METRICS_TOKEN` unset → 404,
      wrong bearer → 401 `{"code":"METRICS_UNAUTHORIZED"}`. _Verify: controller auth matrix
      (404/401/200) + shape test._
- [ ] `apps/backend/src/shared/docs/openapi.yaml` gains the `GET /api/v1/ai/cost` path + schemas and a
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

| Command                                                                      | Result       |
| ---------------------------------------------------------------------------- | ------------ |
| `cd apps/backend && npx vitest run src/modules/ai src/modules/observability` | TBD at close |
| `npm run typecheck --workspace=@mandarin/backend`                            | TBD at close |
| `npm run check:doc-links`                                                    | TBD at close |
| `npm run check:module-boundaries`                                            | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: the cost surface is JSON only (no Prometheus text, no persistence — not
  v1); the admin console is epic 48; retention evidence is 34-11 / 34-12.
