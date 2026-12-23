---
purpose: "Story 48-6 - pivot learner-state adapter consumed by the KPI report, and the KPI gate runner that holds the rollout on the 47 stop signal"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 48-6: Pivot adapter and KPI gate runner

**Status:** completed (AC1 and AC3 ticked; AC2 moved out to OPERATING with the record below, 2026-12-23)

## Requirement

**As a** platform owner, **I want** the rollout gate to read its stop signal from the 47 KPI report and the pivot tiles to show real values, **so that** no rollout step depends on a manual judgement.

This story consumes 47-12 (the pivot learner-state read adapter, reopened in epic 47) and 47-G2 (the volume harness, p95 at or under 40 s at 10^6 rows, owner decision 2). Both are completed in their records. Today `KpiReportService` passes an empty `pivotLearners` list (`apps/backend/src/modules/telemetry/services/KpiReportService.ts:78`); 47-12 replaced that with `PivotLearnerStateReader`.

### Acceptance criteria

- [x] The gate runner reads the 47 `KpiReport` and returns hold or proceed for each cohort step (10%, 50%, 100%). Built and unit-tested as the pure function `decideRolloutStep` in `apps/backend/scripts/verify/rollout-hold-decision.ts` (commit `0a71b652`; 27 of 27, see Verification). Ticked 2026-12-23 as built-and-tested. Wiring the decision into a live rollout step is OPERATING (owner).
- [ ] **Moved out to OPERATING, 2026-12-23 (owner decision, epic 48 close).** Narrowed text: the runner holds the step while the report is loading, and on a failed retention or churn stop signal from the 47 `KpiReport` (`week2Retention` and `pivotChurnCohort`). Failed CR or PS rows (`complianceRows`) are not a stop signal in this story. Reason: `buildKpiReport` emits `complianceRows`, but the 47 report builds them from empty fixture inputs (the header of `apps/backend/src/modules/telemetry/services/kpiReport.ts`), so they carry no real signal yet. The decision function holds on a failed retention or churn signal and on a missing metric (`loading` maps to missing), so the logic exists. What is OPERATING: the owner's numeric floor and ceiling (not set in the epic, not hardcoded) and the wiring of the decision into the runner for each rollout step. The box stays unticked here; the epic 48 README records it as OPERATING.
- [x] The KPI read meets the 47-G2 volume gate before the 10% step (run 2026-12-23 on the test branch, p95 26173 ms, PASS). The runner is `npm run verify:kpi-volume` in `apps/backend` (see Verification). Its exit code is decided by `apps/backend/scripts/verify/kpi-volume-verdict.ts`, unit-tested with fake timings.

### Rules

- The gate reads 47 metrics only. No second metric source is added.
- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.
- The volume harness does not change the index. The index is epic 32's.

## Verification

| Command                                                                                                                              | Result                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run scripts/__tests__/kpi-volume-verdict.test.ts scripts/__tests__/db-target-guard-scripts.test.ts` (apps/backend, unit) | `Test Files 2 passed (2)`, `Tests 16 passed (16)`, 0 skipped. The runner exit code is 0 for a p95 at or under 40000 ms, 1 over it, and the empty or non-finite input is refused. No database.                                                                       |
| `npx vitest run scripts/__tests__/rollout-hold-decision.test.ts` (apps/backend, unit), 2026-12-23                                    | `Test Files 1 passed (1)`, `Tests 27 passed (27)`, 0 skipped. Covers PROCEED, the inclusive floor and ceiling boundaries, each HOLD branch and its reason, the unset floor or ceiling, the missing metric and the insufficient-metric mapping. No database.         |
| `npm run typecheck` (apps/backend)                                                                                                   | Pass (exit 0)                                                                                                                                                                                                                                                       |
| `npm run typecheck:scripts` (apps/backend)                                                                                           | Pass (exit 0)                                                                                                                                                                                                                                                       |
| `npm run lint` (apps/backend)                                                                                                        | Pass (exit 0, 0 errors). The `scripts/` files are outside the eslint config, as before this story.                                                                                                                                                                  |
| `npm run verify:kpi-volume` (apps/backend, test branch through `db:test:run`), 2026-12-23                                            | `seeded volume rows: 1000000 (target 1000000) in 15.4 s; whole ActivityEvent log: 1002850 rows`. `runs: 30`. `whole-log KPI report ms: min 15093, median 22814, p95 26173, max 30033`. `threshold p95 <= 40000 ms: PASS`. `cleaned up 1000000 volume rows`. Exit 0. |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend, test branch), 2026-12-23                                              | `Test Files 57 passed (57)`, `Tests 503 passed (503)`, 0 skipped, exit 0.                                                                                                                                                                                           |
| `npm test` (apps/backend, changed scope), 2026-12-23                                                                                 | `Test Files 346 passed (346)`, `Tests 3544 passed (3544)`.                                                                                                                                                                                                          |

## Status

- Commits: the 48-6 commit `feat(epic-48): wire the KPI volume gate into the release gate` on `epic-48-release-readiness` (SHA derived by `epic:close`).
- Landed: `verify:kpi-volume` runs the 47-G2 harness through `db:test:run` (test branch only). The p95 verdict and the exit code moved into `kpi-volume-verdict.ts`, unchanged in value (threshold 40 s, nearest-rank p95 over 30 runs). The harness refuses any database that is not the test target, as before.
- Dependencies: 47-12 completed (2026-12-23); 47-G2 completed (threshold 40 s). The "blocked until 47-12 and 47-G2" line is removed.
- Not done / limitations:
  - Rollout hold decision: `decideRolloutStep` in `apps/backend/scripts/verify/rollout-hold-decision.ts` is a pure function over `KpiReport.week2Retention` and `KpiReport.pivotChurnCohort`. The floor and ceiling are owner-operating inputs and are not hardcoded. A missing floor or ceiling, or a missing metric, holds. Comparisons are inclusive. It is not wired into the runner: the owner sets the floor and ceiling and wires the step outside the epic.
  - AC1 is ticked as built-and-tested (owner classification 2026-12-23). Wiring the decision into a live rollout is OPERATING. AC2 is moved out to OPERATING (the owner sets the floor and ceiling and wires the step).
  - Owner-operating values, not set in this story: the retention floor and the churn ceiling for `decideRolloutStep`.
  - The runner is an npm script, not a row in the `quality-gates` table. Declaring it as a gate row goes through `add-a-gate`, which this story does not do.
  - The 1 s finding (p95 about 30 s at 10^6 rows) stays recorded in 47-G2. The index request to epic 32 stays open.
