---
purpose: "Story 33-9 — Console hygiene source scan + operations/API docs truth pass (deployment, caching-patterns, architecture, health.md, secret-inventory, env-isolation)"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-9: Console Hygiene & Operations/API Docs Truth Pass

**Status:** planned

## Requirement

**As a** maintainer, **I want** a source-scan test proving backend `console.*` is gone and the
operations/API docs corrected against the new health, metrics and env surfaces, **so that** the
shipped observability spine and the docs say the same thing.

### Acceptance criteria

- [ ] `shared/observability/__tests__/console-hygiene.test.ts` asserts zero `console.*` in
      `apps/backend/src` after the logger rewrite. _Verify: test._
- [ ] `docs/guides/operations/deployment.md`: health-check section (`/api/v1/live`, `/api/v1/ready`,
      legacy `/api/v1/health`, expected `"status": "ok"`), `healthcheckPath` snippet
      (`/api/v1/live`), UptimeRobot line (uptime -> `/live`, dependency health -> `/ready`),
      monitoring section (metrics + alerts), performance-check line -> `/api/v1/metrics`. _Verify:
      `npm run check:doc-links` + truth-check._
- [ ] `docs/guides/operations/caching-patterns.md`: stale `cache.metrics` payload replaced with the
      `/api/v1/metrics` `cache.redis` shape; stale `[CachedTTSService]`/`[RedisCacheService]`
      prefixes replaced with real JSON `service` values + examples; guidance -> `/api/v1/metrics`.
      _Verify: `npm run check:doc-links` + truth-check._
- [ ] `docs/architecture.md` stale "health endpoint exposes hit/miss metrics" claim replaced with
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

| Command                                                  | Result       |
| -------------------------------------------------------- | ------------ |
| `npm run check:doc-links`                                | TBD at close |
| `npm test` (changed)                                     | TBD at close |
| `npx prettier --check docs/epics/epic-33` / touched docs | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: closing records (`epic-33.md` `epic-status: completed`, planning index row)
  land in 33-10.
