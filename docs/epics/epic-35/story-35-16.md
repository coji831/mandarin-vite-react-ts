---
purpose: "Story 35-16 — verification artifact, Tier 1 + Tier 2 gates, AC ticks and epic close"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-16: Verification Artifact & Close

**Status:** completed

## Requirement

**As a** documentation specialist, **I want** the close evidence pack and gates recorded, **so that**
Epic 35 closes with every AC traced to evidence.

The artifact follows the epic-34 precedent (`docs/epics/epic-34/verification-artifact-34-12.md`); the
epic closes without Epic 38 (S-01 ownership split).

### Acceptance criteria

- [x] `docs/epics/epic-35/verification-artifact-35-16.md` records the band property test, the
      non-subset rejection, the mastery-seam contract test, all review queues non-empty, the
      LoopPreview both-loops fixture evidence and the grammar count. _Verify: artifact file + links_
      resolve.
- [x] Tier 1 + Tier 2 gate results are recorded in the pack README Verification table. _Verify: gate
      commands run and recorded._
- [x] `npm run epic:close -- --check --epic 35` is clean and the README ACs are ticked. _Verify:
      close command._

### Rules

- Verification artifacts and docs only — no production code.
- Bump `last-verified` in the same commit as content edits; flip
  `docs/planning/epics/epic-35.md` `epic-status: completed` at close (the pack commit leaves it
  `planned`).
- Re-derive every name, count and endpoint from code before writing; never copy from an older doc.
- Verification artifacts live in the epic pack as `verification-artifact-35-16.md`.

## Verification

| Command                                                                                                                                                                                                                                                                                                                                            | Result                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run epic:close -- --check --epic 35`                                                                                                                                                                                                                                                                                                          | PASS — 0 findings (1 epic folder in scope: `status: completed`, no mandatory-field `TBD`, no unticked AC on a completed story)           |
| `npm run test:full`                                                                                                                                                                                                                                                                                                                                | PASS (exit 0) — backend 187 files / 1962 tests; frontend 208 files / 1603 tests (re-measured at close)                                   |
| `npm run check:doc-links`                                                                                                                                                                                                                                                                                                                          | PASS — `127 current · 127 baseline · 0 new · 0 stale · 789 scanned · ok`                                                                 |
| `npm run generate:system-map` → `npm run check:system-map`                                                                                                                                                                                                                                                                                         | PASS — `docs/README.md` + `docs/coverage.md` regenerated; `apps/backend/docs/design.md` 22/22 modules (incl. `study`)                    |
| `npm run check:solar-parity`                                                                                                                                                                                                                                                                                                                       | PASS — 25/25 gate coverage · C ok · D ok                                                                                                 |
| `cd apps/backend && npx vitest run src/modules/study`                                                                                                                                                                                                                                                                                              | PASS — 14 files / 113 tests                                                                                                              |
| `cd apps/backend && npx vitest run src/modules/review src/modules/goal-router src/modules/quiz/strategies/__tests__/ComprehensionQuizStrategy.test.ts src/modules/quiz/utils/__tests__/comprehension-answer.test.ts`                                                                                                                               | PASS — 15 files / 204 tests                                                                                                              |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/goal-router-preview.test.ts tests/integration/nest/comprehension-gate.test.ts`                                                                                                                                                                          | comprehension-gate 1 passed; goal-router-preview 1 skipped without `RUN_DB_WRITE_TESTS=1` (story-time 35-13 run with the flag: 1 passed) |
| `cd apps/backend && npx vitest run src/nest/guards/__tests__/optional-auth-coverage.test.ts src/modules/study/__tests__/study-queue-openapi.test.ts src/modules/goal-router/__tests__/goal-router-openapi.test.ts src/modules/review/__tests__/srs-mastery-migration.test.ts src/modules/quiz/__tests__/quiz-answer-failed-item-migration.test.ts` | PASS — 5 files / 38 tests (audit-supporting guards)                                                                                      |

## Status

- Commits: `docs(epic-35): close epic with verification artifact` — one commit carrying
  `verification-artifact-35-16.md`, this story doc, the epic README close record (status completed,
  AC1–AC13 + Close ticked, story table 35-16 completed with the fifteen story SHAs, Verification
  table filled, no-shortfall note), planning epic `epic-status: completed` + close banner,
  `epics-25-49.md` row 35 completed, the docs truth-pass fixes (`docs/architecture.md` 22 modules +
  `study` + Goal Router preview + quiz/comprehension counts + Study module bullet,
  `apps/backend/docs/design.md` 22/22 modules + `study`, `apps/backend/docs/api/README.md` 22
  modules / 66 route paths, `apps/backend/README.md` study-queue + preview route rows, `README.md`
  grammar count + goal-router preview + review lanes, `apps/frontend/README.md` preview step +
  dashboard strip + review copy + 8 quiz formats, `docs/guides/setup/backend-development.md` 22
  modules, `docs/guides/getting-started/project-overview.md` module list + `study`,
  `docs/guides/data/seed-pipeline.md` date bump, `docs/knowledge-base/data/shared-data-model.md`
  grammar count, `docs/knowledge-base/frontend/strategy-pattern-frontend.md` 8 frontend formats,
  `docs/knowledge-base/data/hsk-dataset-verification.md` dated grammar-count note), and the
  regenerated `docs/README.md` + `docs/coverage.md`.
- Not done / limitations: close evidence only; no implementation scope. Residual risk and
  carry-forward (`fast_casual` preview null until Epic 38; `passageId` required for comprehension;
  grammar SRS rating not v1; band sizes 11–13 `degraded: true`; weekly speaking rail → 37; Pinyin
  removal → 39; FSRS → 45; EXP-01 fallback not invoked since 148 was reached) are recorded in
  `verification-artifact-35-16.md`.
