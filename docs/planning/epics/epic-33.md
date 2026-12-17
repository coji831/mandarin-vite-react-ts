---
purpose: "Observability & Production Hardening"
status: ratified
last-verified: 2026-12-17
type: planning
epic-status: completed
dependencies: []
---

# Epic 33 — Observability & Production Hardening

> **Closed 2026-12-17 (33-1–33-10).** All four ACs and the Tier 1 + Tier 2 close evidence are recorded in the epic pack's verification artifact.

**Goal:** Close the P1–P6/P10 observability gaps with a lightweight spine — structured logs, health split, ErrorBoundary, metrics/alerting — so `AICallLog`/SSE are interpretable. **In-repo = the deliverable** (no satellite). **Closes first, without `AICallLog`** (recorded 2026-12-16): the cost slice moved to Epic 34.

**Boundary — IN:** structured JSON logging + levels + requestId/traceId (**P1**); request/access-log middleware (**P2**); health liveness/readiness split — `/live` (no deps) vs `/ready` (deps), stop billing Gemini per probe (**P3**); frontend global ErrorBoundary + consent-gated client error capture, PII-safe, reusing requestId (**P4**); metrics surface (request rate/errors/latency, Redis hit-rate from the existing cache hit/miss logging — `CacheService.get` logs hits/misses via `logger.cacheHit`/`cacheMiss`; no `withCache` helper and no cache-metric counter exist in the tree, and the caching-patterns doc's in-memory health-payload hit-rate is not returned by the Nest health controller — corrected 2026-12-16) (**P5-app**); alerting (error-rate, Redis connectivity, Gemini/TTS failure) (**P6**); console hygiene (**P10** — the server-side feature-flag store is Epic 34's, clause 4; corrected 2026-12-16).

**Boundary — NON-GOALS (OUT):** `usageMetadata` parsing → 34 (P7); **cost-per-feature metrics and AI-cost alerting → 34** (S-02, recorded 2026-12-16: 33 closes first without `AICallLog`; the gateway epic owns the log and the cost surface); funnel/activation capture (**P9/G7**) → **deferred by O3** until the costing feature (owner-decision item, not built here); full OTel/Sentry → over-investment at this scale (recorded as a known limitation in this epic's BR per C5; no `LIMITATIONS.md` exists in the tree — re-measured 2026-12-16). _(Premise correction 2026-12-15: both "→ 29" were old-numbering residue — old 29 → new 34, the AI gateway / `AICallLog` / cost-governance epic; new 29 is the Shared Pinyin & Tone Gate; see [Old to new](../epics-25-49.md#old-to-new).)_

**Seam contracts (clause 3, recorded 2026-12-16):** 33's first story declares the health and metrics routes in `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js:7`) — liveness, readiness, metrics — under the existing `/api` global prefix (`apps/backend/src/nest/configure-app.ts:55`); `ROUTE_PATTERNS.health` stays as the legacy alias (OI-10). No consumer epic imports a 33 type.

**Rough AC (4):**

1. BE: all logs structured JSON with level + requestId/traceId; access-log middleware records method/path/status/duration/requestId.
2. BE: `/live` (no deps) vs `/ready` (deps) split; health no longer bills Gemini per probe (OI-10 resolution: `/api/v1/live` = process-alive only, no deps/Gemini/TTS; `/api/v1/ready` = Redis ping + Prisma/DB + TTS cache path; Gemini moves to a low-frequency non-polled check; `/api/v1/health` stays a legacy alias and `apps/backend/railway.toml` `healthcheckPath` repoints to liveness — recorded 2026-12-16).
3. FE: global ErrorBoundary renders a fallback + captures consent-gated, PII-safe client errors (`window.onerror`/`unhandledrejection`) with requestId.
4. BE: metrics endpoint exposes request rate/errors/latency + Redis hit-rate; alerting wired on error-rate + Redis connectivity + Gemini/TTS failure. (Cost-per-feature and AI-cost alerting are Epic 34's, 2026-12-16.)

**UI scope:** `UI: ErrorBoundary fallback screen + error-capture consent banner — design spec TBD`.

**Dependencies:** none — closes first on its own slice (structured logs, health split, ErrorBoundary, metrics + alerting; no `AICallLog`). **Blocks:** 34 (its P1/P2 structured logging must land before 34 closes — AI-call logs are unreadable without it; edge 33 → 34), 47 (observability) and 48 (release gate). _(Rewritten 2026-12-16: the old "parallel to 27-34 / Must land P1/P2 before 34 closes" partial cycle through `AICallLog` is split — 33 ships first, 34 owns the cost slice. The 31 edge was removed 2026-12-16 — clause 2: Epic 31's `Dependencies` line no longer lists 33 because no 31 story consumes a 33 artefact.)_

**Close criteria:** BR/impl; Tier 1 + Tier 2 (both apps); verification artifact confirming the log/health/metrics evidence; operations docs updated — `docs/guides/operations/deployment.md` (health-check section and `healthcheckPath`), `docs/guides/operations/caching-patterns.md` (cache metrics) — and `apps/backend/railway.toml` `healthcheckPath` repointed to the liveness route (OI-10). _(Premise corrected 2026-12-16: no "live-ops doc" and no production-readiness convention exists in the tree; these are the files that carry the content today.)_

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **What P1/P2/P3 … mean** → the inventory's Section G rows G1–G8: P1 = structured JSON logs, P2 =
  access-log middleware, P3 = health split, P4 = ErrorBoundary + consent-gated capture, P5/P6 = metrics +
  alerting, P7/P8 = `usageMetadata` + `AICallLog` outcome linkage (34's), P9 = funnel capture (deferred,
  O3), P10 = server-side feature flags (34's). Source: `docs/business/research/feature-inventory.md:153-160`.
  `P5-app` is not in the inventory — read it as the app-side half of G5 (the AI-cost half is 34's, S-02).
- **What health routes exist and where they go** → `GET /api/v1/health` today
  (`apps/backend/src/modules/health/nest/health-nest.controller.ts:60`, global prefix `api` at
  `apps/backend/src/nest/configure-app.ts:55`; `ROUTE_PATTERNS.health = "/v1/health"`), and it calls
  `GeminiService.healthCheck()` per probe (:84). OI-10 resolves the split: `/live` no deps, `/ready` deps
  - TTS cache path, Gemini on a low-frequency non-polled check, `/api/v1/health` kept as legacy alias,
    `apps/backend/railway.toml` `healthcheckPath` (currently `/api/v1/health`) repointed to liveness.
    Source: `docs/planning/open-items-oi-1-10.md:88-94`.
- **Where the Redis hit-rate comes from** → the existing cache hit/miss logging: `CacheService.get` logs
  hits via `logger.cacheHit`/`cacheMiss` (`apps/backend/src/shared/utils/logger.ts:41,49`). No cache-metric
  counter (`hitRate`, `withCache`) exists in the backend source, and the Nest health controller returns
  only `services: { gemini, tts }` + `cache.redis.connected`
  (`apps/backend/src/modules/health/nest/health-nest.controller.ts:108-113`) — `docs/guides/operations/caching-patterns.md:88-106`
  documents a TTS hit/miss payload that the code no longer returns (stale doc; noted for the BR).
- **What "console hygiene" targets** → the backend logger is a plain prefixed `console.log`/`console.error`
  helper with no JSON, levels or requestId (`apps/backend/src/shared/utils/logger.ts`); P1 replaces it and
  no other `console.*` stays.
- **ErrorBoundary starting point** → no global ErrorBoundary exists today (2026 validation: "No
  ErrorBoundary, no analytics, no telemetry, no feature flags"); only a feature-local `HubErrorBoundary`
  (`apps/frontend/src/features/lexical-hub/components/HubErrorBoundary/`) and the shared `ErrorScreen`
  (registry, fetch-level). Promote the boundary pattern; `ErrorScreen` is the fallback surface. Source:
  `docs/business/research/feature-validation-2026.md:34`.
- **What "consent-gated" requires** → default-deny until opt-in: EDPB Art 5(3) is technology-neutral and
  covers local storage, IndexedDB and fingerprinting, and Consent Mode "Basic" blocks collection until
  consent. Capture is PII-safe — requestId and error metadata only, no user text or identifiers. Source:
  `docs/business/research/research-findings-2026.md:45,330-333` (M18).
- **Where a captured client error goes** → no analytics/Sentry in v1 (full OTel/Sentry is a non-goal):
  default is a backend route declared in `ROUTE_PATTERNS` that writes one structured log line (P1) with
  the requestId — no new store, no third-party SDK.
- **Metrics endpoint guard** → no admin role exists in v1 (C9 deferred), so default is a `ROUTE_PATTERNS`
  route under `/api/v1/...` guarded by an env-configured bearer token (no default secret —
  `docs/guides/conventions/security.md` §2).
- **Alerting channels** → none exist in the tree; alerting is wired on the metrics/log signals (error-rate,
  Redis connectivity, Gemini/TTS failure) with no new vendor (full OTel/Sentry is a non-goal).
- **External monitors** → UptimeRobot pings the health endpoint every 5 min
  (`docs/guides/operations/deployment.md:419`); OI-10's residual risk says re-point dependency-health
  monitors to `/ready` while in-repo callers keep the legacy alias.
- **The cost slice is not built here** → cost-per-feature metrics and AI-cost alerting moved to 34
  (S-02, 2026-12-16); the cost surface is 34's own (34 AC6).

**Owner-only decisions:**

- **Q1 — confirm Epic 33 exists** (the plan's owner shortlist item: the observability epic's existence and
  the OB1–OB6 proposals are formally still pending, `epics-25-49.md:376-377`;
  `feature-validation-2026.md:152`). **Default: confirm** — every content decision is already resolved
  (OI-8, OI-10) and the dependency graph already assumes 33 closes first.

---

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
