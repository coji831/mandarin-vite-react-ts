---
purpose: "Story 47-12 - pivot learner-state read adapter so cleanHanziAdoption and pivotChurnCohort stop reporting insufficient in production (carry-forward a)"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 47-12: Pivot learner-state read adapter

**Status:** completed

## Requirement

**As a** platform owner, **I want** the two pivot tiles to read real learner state, **so that** the pivot churn and clean-hanzi adoption numbers mean something in production.

Before 47-12, `KpiReportService.loadReport` (`apps/backend/src/modules/telemetry/services/KpiReportService.ts`; cited by symbol because the line has moved) passed an empty list for pivot learners (`pivotLearners: []`), so `cleanHanziAdoption` and `pivotChurnCohort` (`apps/backend/src/modules/telemetry/services/kpiReport.ts:129-130`) report insufficient. The pivot module already reads learner state through `PivotRepository` (`apps/backend/src/modules/pivot/repositories/PivotRepository.ts`: `findPhaseGateByUser`, `findAudioSpokenWordEvidence`).

### Acceptance criteria

- [x] A read adapter supplies `pivotLearners` to the KPI report from `PivotRepository`, read-only. Path: `PivotLearnerStateReader` (pivot module, exported through the pivot barrel) reads `PivotRepository`; `KpiReportService` takes it through the structural `PivotLearnerSource` port, so telemetry does not import pivot internals.
- [x] On seeded fixtures on a disposable database, the two pivot tiles return a value (AC4 of 47). Observed: `cleanHanziAdoption` and `pivotChurnCohort` `insufficient: false` with denominators of at least 2 and 1 (integration test, 2026-12-22).
- [x] An empty cohort returns 0, not an error (47 AC4 kept). Unit: `listFastCasualLearners` returns `[]` with no evidence query; the KPI tiles report `value: 0, insufficient: true` for an empty cohort (existing kpiReport test).
- [x] The adapter adds no write path and no event type (47 clause 7). It returns no PII: the result is `userId`, `track`, the mastered count and the acknowledgment time.
- [x] The KPI route stays admin-guarded (`GET /v1/admin/telemetry/kpis`). The controller and its guards are unchanged; only the service's dependency changed.

### Rules

- Owner: epic 47, reopened 2026-12-22. Epic 40 is not reopened for this.
- Integration tests run against the disposable `DATABASE_URL` only.

## Verification

| Command                                                                                                                          | Result                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/pivot src/modules/telemetry` (apps/backend, unit)                                                    | PASS: 13 files, 148 tests (includes the reader unit test and the pivot-tile wiring test in `kpiReport.test.ts`) |
| `npx vitest run --config vitest.integration.config.ts tests/integration/pivot-learner-state.test.ts` (apps/backend, test branch) | PASS: 2 of 2, 0 skipped (adapter reads the seeded learners; KPI pivot tiles defined on the seeded fixtures)     |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                | PASS (`tsc --noEmit`, no output)                                                                                |
| `npm run lint --workspace=@mandarin/backend` (`eslint .`)                                                                        | PASS (no findings printed)                                                                                      |
| `npm run test:full --workspace=@mandarin/backend`                                                                                | PASS: 326 files, 3333 tests                                                                                     |

## Status

- Commits: the 47-12 commit (`feat(epic-47): add pivot learner-state read adapter`).
- Landed: `PivotRepository` bulk reads (fast_casual gates; `audio_spoken` evidence for a user set, chunked at 5000); `PivotLearnerStateReader` using the shared `countMasteredSpoken` predicate and a shared `toSpokenMasteryRow` mapping (also used by `createPivotStatusService`); `KpiReportService` takes the pivot source instead of `pivotLearners: []`; `TelemetryModule` wires it through `PivotModule`.
- Behaviour change: the two pivot tiles now report real values when Fast Casual learners exist. With no such learners they stay `insufficient: true`, as before.
- Not done / limitations: `PhaseGate` has no foreign key to `User`, so the telemetry registered-only guard is not applied on this read path. Guests have no PhaseGate row, so no guest key can enter it; an orphan PhaseGate row from a hard-deleted user would count. The IN list is chunked at 5000 ids per query, and the whole cohort is read on every KPI request (the volume question is story 47-G2).
