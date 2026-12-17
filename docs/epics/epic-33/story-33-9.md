---
purpose: "Story 33-9 — Console hygiene source scan + operations/API docs truth pass (deployment, caching-patterns, architecture, health.md, secret-inventory, env-isolation)"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 33-9: Console Hygiene & Operations/API Docs Truth Pass

**Status:** completed

## Requirement

**As a** maintainer, **I want** a source-scan test proving backend `console.*` is gone and the
operations/API docs corrected against the new health, metrics and env surfaces, **so that** the
shipped observability spine and the docs say the same thing.

### Acceptance criteria

- [x] `shared/observability/__tests__/console-hygiene.test.ts` asserts zero `console.*` in
      `apps/backend/src` after the logger rewrite. _Verify: test._
- [x] `docs/guides/operations/deployment.md`: health-check section (`/api/v1/live`, `/api/v1/ready`,
      legacy `/api/v1/health`, expected `"status": "ok"`), `healthcheckPath` snippet
      (`/api/v1/live`), UptimeRobot line (uptime -> `/live`, dependency health -> `/ready`),
      monitoring section (metrics + alerts), performance-check line -> `/api/v1/metrics`. _Verify:
      `npm run check:doc-links` + truth-check._
- [x] `docs/guides/operations/caching-patterns.md`: stale `cache.metrics` payload replaced with the
      `/api/v1/metrics` `cache.redis` shape; stale `[CachedTTSService]`/`[RedisCacheService]`
      prefixes replaced with real JSON `service` values + examples; guidance -> `/api/v1/metrics`.
      _Verify: `npm run check:doc-links` + truth-check._
- [x] `docs/architecture.md` stale "health endpoint exposes hit/miss metrics" claim replaced with
      `/api/v1/metrics`; `apps/backend/docs/api/health.md` documents `/v1/live`, `/v1/ready` and the
      legacy `/v1/health`; `docs/guides/operations/{secret-inventory.md,env-isolation.md}` list the
      new env vars + `HEALTH_PROBE_EXTERNAL`; `.env.example` final check. _Verify:
      `npm run check:doc-links` + truth-check._

### Rules

- Docs reflect measured behaviour only — no fabricated counts or endpoints; dates bumped in-commit.
- Correct the stale caching-patterns and architecture claims against the code, not older docs
  (premise corrections 2/4).
- The console-hygiene scan mirrors the existing activity "no setInterval" source-scan test; frontend
  `console.*` (`useAutoSaveProgress.ts`) is out of scope.
- No planning-epic edits in this story.

## Verification

| Command                                                                                                    | Result                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `npm run check:doc-links`                                                                                  | Pass — 127 current · 127 baseline · 0 new · 0 stale · 756 markdown files scanned (47 files with pinned baseline breaks) |
| `npm run test:changed:backend` (`npm test` changed scope — the added test file is the only changed source) | Pass — 3 files changed in `apps/backend`; affected tests 1 file / 3 tests (console-hygiene)                             |
| `cd apps/backend && npx vitest run src/shared/observability/__tests__/console-hygiene.test.ts`             | Pass — 1 file / 3 tests                                                                                                 |
| `npm run format:check:changed` (`npx prettier --write` on touched files)                                   | Pass — 9 files changed vs HEAD, 9 checked, every changed file formatted                                                 |
| `npm run check:commit-message`                                                                             | Pass — `docs(story-33-9): console hygiene and operations docs truth pass` validated (no `Co-authored-by` trailer)       |

## Status

- Commits: `docs(story-33-9): console hygiene and operations docs truth pass` — docs truth pass for
  the Epic 33 observability spine: `docs/guides/operations/deployment.md` (health-check section
  rewritten for `/api/v1/live`, `/api/v1/ready` 200/503 and legacy `/api/v1/health` with
  `"status": "ok"`; `railway.toml` `healthcheckPath` snippet → `/api/v1/live`; UptimeRobot →
  `/live` + `/ready`; in-repo `/api/v1/metrics` + `event: "alert"` monitoring section;
  performance-check line → `/api/v1/metrics`; troubleshooting probes),
  `docs/guides/operations/caching-patterns.md` (stale `cache.metrics` block → `/api/v1/metrics`
  `cache.redis` `{ hits, misses, total, hitRate }` with bearer auth / unset-404 rule; real JSON log
  examples for `CacheService` `cache_hit`/`cache_miss` and the `AudioSynthesizer` / `GcsFileStore` /
  `AudioPathCache` loggers; guidance → `/api/v1/metrics`), `docs/architecture.md` (stale health
  hit/miss claim → `/api/v1/metrics` + `/live`/`/ready` split), `apps/backend/docs/api/health.md`
  (`/api/v1/live`, `/api/v1/ready`, legacy `/api/v1/health` + 500 branch),
  `apps/backend/docs/api/README.md` (path count 59 → 63, module list → 20 incl. `observability`),
  `docs/guides/operations/secret-inventory.md` + `env-isolation.md` (Epic 33 env vars +
  `HEALTH_PROBE_EXTERNAL`); stages `apps/backend/src/shared/observability/__tests__/console-hygiene.test.ts`
  (written by the Backend Engineer link; not edited here). `.env.example` was verified against
  `shared/config/index.ts` — all 10 Epic 33 env vars present with matching default/comment (no edit
  needed).
- Not done / limitations: closing records (`epic-33.md` `epic-status: completed`, planning index row,
  verification artifact) land in 33-10. Stale claims flagged out of scope in this story and fixed in
  the 33-10 close commit: `docs/architecture.md` "Current modules (18)" (measured 20 under
  `apps/backend/src/modules/` — corrected to 20, adding `activity` and `observability`);
  `apps/backend/src/shared/docs/openapi.yaml` header said "19 backend modules" (measured 20 — it
  omitted `activity`; corrected to 20 with the `activity` + `goal-router-openapi.test.ts` pin
  updated); `apps/backend/docs/api/env.md` and
  `docs/guides/getting-started/environment-setup.md` did not list the Epic 33 env vars (10 vars
  added to each). Frontend `console.*` (`useAutoSaveProgress.ts`) is out of scope per the story
  rules.
