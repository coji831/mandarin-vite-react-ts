---
purpose: "Story 34-12 — verification artifact, Tier 1 + Tier 2 gates, AC ticks and epic close of Epic 34"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-12: Verification Artifact & Close

**Status:** completed

## Requirement

**As a** backend engineer (epic owner), **I want** the close evidence recorded, **so that** the epic
closes on real gates.

Close criteria from the binding epic: BR/impl, Tier 1 + Tier 2 (backend type-check, full suite,
backend-audit) and a verification artifact with quota-table enforcement, circuit-breaker,
two-feature shared-counter and retention drop-job evidence.

### Acceptance criteria

- [x] `docs/epics/epic-34/verification-artifact-34-12.md` committed with the Tier 1 + Tier 2 gate
      table, quota-table enforcement evidence, the circuit-breaker test, the two-feature
      shared-counter test and the retention drop-job evidence (scratch DB, never the shared dev DB).
      _Verify: artifact file + gate commands._
- [x] This README's Verification table filled, status `completed`, story table statuses and
      AC1–AC6 ticked, and every story doc `completed`. _Verify: `npm run epic:close -- --check --epic 34` clean._
- [x] Close gate sweep: Tier 1 (format, lint, build, `npm test`, `check:commit-message`) + Tier 2
      (`test:full`, backend type-check, backend-audit, `check:module-boundaries`, `check:doc-links`,
      `check:solar-parity`). _Verify: recorded in the artifact._
- [x] `docs/epics/epic-34/README.md` front matter `status: completed` + planning epic
      `docs/planning/epics/epic-34.md` `epic-status: completed` + `epics-25-49.md` row 34 completed
      (the close skill's doc-truth pass). _Verify: `npm run epic:ready -- 35` reads the status._

### Rules

- Never run `prisma migrate reset`; the drop proof uses a separate `DATABASE_URL`.
- No doc claim in this commit without a code/gate measurement behind it (truth-check: endpoints,
  names, counts, data source, links, dates, tooling).
- The pack lands as one commit per story; the close commit carries the artifact + README ticks.

## Verification

| Command                                                                                        | Result                                                                                                    |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `npm run epic:close -- --check --epic 34`                                                      | PASS — 0 findings (1 epic folder in scope: `status: completed`, no mandatory-field `TBD`, no unticked AC) |
| `npm run test:full`                                                                            | PASS (exit 0) — backend 163 files / 1672 tests; frontend 189 files / 1451 tests                           |
| `npm run check:doc-links`                                                                      | PASS — `127 current · 127 baseline · 0 new · 0 stale · 771 scanned · ok`                                  |
| `npm run check:solar-parity`                                                                   | PASS — `25/25` gate coverage · C ok · D ok                                                                |
| `cd apps/backend && npx vitest run src/modules/ai`                                             | PASS — 24 files / 209 tests                                                                               |
| `cd apps/backend && npx vitest run src/modules/audio src/modules/readers`                      | PASS — 11 files / 114 tests                                                                               |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/ai` | PASS — 2 files / 3 tests, 0 skipped (`two-feature-budget` 1, `quota-counter-atomicity` 2)                 |
| `cd apps/backend && npx vitest run src/nest/guards/__tests__/optional-auth-coverage.test.ts`   | PASS — 1 file / 11 tests                                                                                  |
| `npm run generate:system-map` → `npm run check:system-map`                                     | PASS — `docs/README.md` + `docs/coverage.md` regenerated; `backend/docs/design.md` 21/21 modules          |

## Status

- Commits: `docs(epic-34): close epic with verification artifact` — one commit carrying
  `verification-artifact-34-12.md`, this story doc, the epic README close record (status completed,
  AC1–AC6 + Close ticked, story table 34-7…34-12 completed, Verification table filled), planning
  epic `epic-status: completed` + close banner, `epics-25-49.md` row 34 completed, the docs
  truth-pass fixes (`docs/architecture.md` 21 modules + `ai` + the stale frontend-pattern bullets,
  `apps/backend/docs/design.md` 21/21 modules + `ai`, `apps/backend/docs/api/env.md`
  `GEMINI_QUALITY_MODEL`, `docs/guides/getting-started/environment-setup.md` the three Epic 34 env
  vars, `docs/guides/getting-started/project-overview.md` / `docs/guides/setup/backend-development.md`
  / `docs/guides/conventions/frontend.md` module/feature lists,
  `docs/guides/operations/env-isolation.md` AI env row, `apps/backend/README.md` `/api/v1/ai/cost` +
  TTS quota rows, `story-34-11.md` re-measured retention test count 14 → 13), and the regenerated
  `docs/README.md` + `docs/coverage.md` (SHA derived from git by `npm run epic:close`).
- Not done / limitations: residual risk MEDIUM (guest quota keyed on unsigned `X-Device-Id` /
  `X-Client-Fingerprint` headers + no express limiter on `/api/v1/tts` and the readers
  passage-audio POST) — adopted design, carried to Epic 48 VER-03; AI counter keys are not
  env-scoped (R5); the retention drop-job transcript is the Story 34-11 scratch-DB run (not
  re-executed in the close commit; scratch DB only, shared dev DB untouched). Full list:
  `verification-artifact-34-12.md` → Residual risk and carry-forward and Notes / limitations;
  deferrals stay in the README's Deferrals section with their receivers.
