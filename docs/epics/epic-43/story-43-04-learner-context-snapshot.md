---
purpose: "Story 43-04 — Learner-context snapshot assembled in-process from getStudiedSet, PhaseScope and 32's ActivityEvent signals"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-04: Learner-context snapshot

**Status:** completed

## Requirement

**As a** learner, **I want** the assistant to know what I have studied and where I am in the syllabus, **so that** its answers fit my level.

The snapshot is built in-process from closed contracts; no E.5 endpoint is called (deferred by A33). This story is the AC3 precondition.

### Acceptance criteria

- [ ] The studied set comes from `getStudiedSet` in `packages/shared-constants/src/mastery.js`; the code imports it and does not redeclare it; verify with a grep.
- [ ] The scope comes from Epic 42's `PhaseScope`; verify with a test.
- [ ] The signals are the Epic 32 `ActivityEvent` signals; verify with a test that reads the fixture.
- [ ] A cold-start learner with an empty studied set gets a valid, empty snapshot; verify with a test.

### Rules

- Imports only. No new contract is declared here.

## Verification

| Command                                                                                                    | Result                                                                                            |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run format:check` (row 1)                                                                             | pass: all matched files use Prettier code style                                                   |
| `npm run lint` (row 2)                                                                                     | pass: 0 errors, 30 warnings (none in `modules/assistant`)                                         |
| `npm run lint:css --workspace=@mandarin/frontend` (row 3)                                                  | pass: 0 errors, 6 warnings (no stylesheet changed)                                                |
| `npm run build` (row 4)                                                                                    | pass: frontend and backend builds exit 0                                                          |
| `npm run typecheck --workspace=@mandarin/backend` (row 4 type-check)                                       | pass: `tsc --noEmit` clean                                                                        |
| `npx vitest run apps/backend/src/modules/assistant` (row 5, scoped)                                        | pass: 14 files, 195 tests                                                                         |
| `npx vitest run --changed apps/backend` (row 5, changed scope)                                             | pass: 17 files passed, 1 skipped; 292 tests passed, 1 skipped                                     |
| `npm test` (row 5)                                                                                         | pass: 82 tests (shared-utils project; changed-scope run)                                          |
| `grep getStudiedSet` (AC1: import, not redeclared)                                                         | pass: declared only in `packages/shared-constants`; imported in `LearnerContextBuilder.ts`        |
| `grep` for the E.5 routes in `modules/assistant` (AC3 deferral)                                            | pass: no match                                                                                    |
| `npm run check:commit-message` (row 21)                                                                    | run at commit                                                                                     |
| `npm run format:check` (row 1, fold fix)                                                                   | pass: all matched files use Prettier code style                                                   |
| `npm run lint` (row 2, fold fix)                                                                           | pass: 0 errors, 30 warnings                                                                       |
| `npm run build` (row 4, fold fix)                                                                          | pass: exit 0                                                                                      |
| `npm run typecheck --workspace=@mandarin/backend` (row 4, fold fix)                                        | pass: `tsc --noEmit` clean                                                                        |
| `npx vitest run src/modules/activity src/nest/guards src/modules/assistant` (rows 5 and 7 scans, fold fix) | pass: 34 files, 378 tests (taxonomy scan, sole-writer scan, optional-auth srsCardState inventory) |
| `npm run test:full --workspace=@mandarin/backend` (row 6, fold fix)                                        | pass: 263 files, 2758 tests                                                                       |
| `node scripts/check-module-boundaries.mjs` (row 7 ledger, fold fix)                                        | pass: exit 0                                                                                      |

## Status

- Commits: one, for this story (the SHA is derived by `npm run epic:close`).
- Fold: the review fix was folded into this story's commit. The study-row read goes through the study module's reviewed `findLearnerSrsRows` and the signal counts through the activity module's `countEventsByType`, so no `srsCardState` or `activityEvent` query lives in the assistant module; the optional-auth inventory row for `/v1/assistant/turns` records the guest short-circuit.
- Summary: learner-context snapshot assembled in-process (`LearnerContextBuilder`) from `getStudiedSet`, `PhaseScope` and the 13 ActivityEvent taxonomy counts, wired into the turn service as `AssistantTurnInput.learnerContext` with a fail-open empty fallback; cold start and guest owners yield the valid empty snapshot.
- Not done / limitations:
  - The phase scope has no learner-to-phase mapping in the closed contracts yet, so the production scope source returns an empty `PhaseScope` (unranked), as `ExplainService` does.
  - The signal test checks the typed taxonomy from `@mandarin/shared-types` rather than reading Epic 32's `taxonomy-only.fixtures.ts`, because a test in this module may not import another module's fixture.
  - The fake model adapter ignores `learnerContext`; the real model and tool use arrive in 43-05.
  - Depends on 43-01 and on Epics 32, 35 and 42 being closed (they are).
