---
purpose: "Story 33-10 — Epic 33 verification artifact (evidence by AC/story), README close record, planning epic epic-status: completed, epic:close --check"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 33-10: Verification Artifact & Close

**Status:** completed

## Requirement

**As a** maintainer, **I want** one measured verification artifact recording the log, health,
ErrorBoundary, metrics and alerting evidence, **so that** Epic 33 closes on facts.

### Acceptance criteria

- [x] `docs/epics/epic-33/verification-artifact-33-10.md` records measured evidence by AC/story:
      AC1 (logger JSON/level/redaction, ALS -> access log, access-log fields + exclusions, no
      `console.*` scan); AC2 (`/live` 200 no-deps, `/ready` 200/503 matrix, Gemini monitor
      fake-timer + no Gemini on any probe, legacy parity, `railway.toml`, `pr-smoke`); AC3
      (ErrorBoundary fallback + `headingLevel`, consent default-deny, payload scrub/no-stack,
      endpoint 202 + one `client_error` line, 400 strict, rate-limit, `X-Request-Id`); AC4
      (`/metrics` auth matrix 404/401/200, shape, cache counters + `cacheMiss` log, alert
      transition tests, `alerts` block). _Verify: artifact tables._
- [x] Epic README status -> completed and the Verification table filled from measured runs; Tier 1 + Tier 2 recorded; `npm run epic:close -- --check --epic 33` passes (0 findings). _Verify:
      command output._
- [x] `docs/planning/epics/epic-33.md` front-matter `epic-status: completed`; `docs/planning/epics-25-49.md`
      row 33 updated — in the close commit only. _Verify: `npm run epic:close -- --check --epic 33`._
- [x] Limitations recorded: in-process metrics reset on restart, no Prometheus text, aborted
      requests not access-logged, frontend console untouched. _Verify: artifact notes._

### Rules

- Evidence is measured, not narrative — no `TBD` and no unticked AC on completed stories at close.
- Close follows the `epic-close` skill; no fabricated gate results.
- Do not edit binding consumer epics in this pack; stale lines are recorded as truth-check notes.

## Verification

| Command                                                                                                                                                                         | Result                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tier 1: `npm run format:check:changed`; `npm run lint`; `npm run lint:css --workspace=@mandarin/frontend`; `npm run build`; `npm test`; `npm run check:commit-message`          | PASS (exit 0; lint 0 errors / 30 pre-existing warnings; lint:css 0 errors / 6 pre-existing warnings; commit-message 11 checked · 0 findings · 2 warnings) |
| Tier 2: `npm run test:full`                                                                                                                                                     | PASS (exit 0 — backend 131 files / 1400 tests; frontend 189 files / 1451 tests)                                                                           |
| Tier 2: `npm run test-storybook --workspace=@mandarin/frontend`                                                                                                                 | PASS (43 files / 168 tests)                                                                                                                               |
| Tier 2: `npm run check:registry-stories`; `npm run check:module-boundaries`; `npm run check:page-inventory`; `npm run design:lint`                                              | PASS (`All 42 shared component(s) PASS`; 0 violations; `23 entries (21 conforms, 2 diverges)`; `0 errors, 0 warnings, 0 infos`)                           |
| Tier 2: `npm run check:design-parity`; `npm run check:spine-parity`; `npm run check:class-catalog`; `npm run check:load`; `npm run check:solar-parity`; `npm run check:closure` | PASS (45 pairs; 91/2/48; 160 classes; 17,722 B always-on; 25/25; 0 dangling)                                                                              |
| Tier 2: `npm run generate:system-map` → `npm run check:system-map`                                                                                                              | PASS (regenerated `docs/README.md` + `docs/coverage.md`; `design.md` 20/20 modules)                                                                       |
| Tier 2: `npm run typecheck --workspace=@mandarin/backend`                                                                                                                       | PASS (exit 0)                                                                                                                                             |
| Tier 2: `npm run check:doc-links`                                                                                                                                               | PASS (`127 current · 127 baseline · 0 new · 0 stale · 757 scanned · ok`)                                                                                  |
| Tier 2: `npm run epic:close -- --check --epic 33`                                                                                                                               | PASS (0 findings)                                                                                                                                         |
| Tier 2: Gate 11 frontend-audit / Gate 12 backend-audit                                                                                                                          | PASS (frontend: Parts 1–4, 3 LOW — F1/F2 fixed in this commit, F3 advisory; backend: rules 1–8 PASS, rule 9 doc-truth fixed in this commit)               |
| Tier 2: `cd apps/backend && npx vitest run src/modules/goal-router/__tests__/goal-router-openapi.test.ts src/modules/observability`                                             | PASS — 7 files / 81 tests (re-measured 2026-12-18)                                                                                                        |
| Tier 2: `cd apps/frontend && npx vitest run src/shared/layouts src/shared/errors --project='!storybook'`                                                                        | PASS — 6 files / 48 tests                                                                                                                                 |

## Status

- Commits: `docs(story-33-10): add verification artifact and close epic 33` (the close commit on
  `epic-33-observability-hardening`, PR #80 HEAD, after the code-review fixes were folded into their
  story commits via autosquash — story SHAs `0ae20184` … `10c2d652` + the close commit on top, tree
  identical, 0 conflicts) — `verification-artifact-33-10.md`,
  README close record (status completed, ticked ACs, re-measured Verification table at 2026-12-18,
  close notes + surface table + code-review-fix notes), planning epic `epic-status: completed` +
  close banner, `epics-25-49.md` row 33 completed + dated, regenerated `docs/README.md` +
  `docs/coverage.md`, truth-check doc fixes (`docs/architecture.md`, `apps/backend/docs/design.md`,
  `apps/backend/docs/api/env.md`, `docs/guides/getting-started/environment-setup.md`,
  `story-33-9.md`, root `README.md`), and the audit + code-review fixes (Gate 11 F1/F2 frontend;
  Gate 12 rule 9 OpenAPI header + openapi pin test; 8 code-review findings — 2 MEDIUM + 6 LOW —
  folded in the story and close commits; re-measured backend `test:full` 131 files / 1400 tests).
- Not done / limitations: in-process metrics reset on restart; no Prometheus text (JSON snapshot
  only); aborted requests (no `res` `finish`) are not access-logged or counted; frontend `console.*`
  untouched (`useAutoSaveProgress.ts`); `METRICS_TOKEN` must be provisioned in Railway (unset → 404
  by design, an ops step); alert state is in-process with no pager/vendor. Carry-forward: Epic 32's
  deferred "Scheduled retention trigger (cron/ops runner) → epic 33" is not in the binding Epic 33
  scope — recorded in the README close notes, receiver Epic 34. Deferred items are listed in the
  README Deferrals, each with its receiver.
