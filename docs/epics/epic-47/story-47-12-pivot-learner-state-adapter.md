---
purpose: "Story 47-12 - pivot learner-state read adapter so cleanHanziAdoption and pivotChurnCohort stop reporting insufficient in production (carry-forward a)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 47-12: Pivot learner-state read adapter

**Status:** planned

## Requirement

**As a** platform owner, **I want** the two pivot tiles to read real learner state, **so that** the pivot churn and clean-hanzi adoption numbers mean something in production.

`KpiReportService` passes an empty list for pivot learners (`apps/backend/src/modules/telemetry/services/KpiReportService.ts:78`, `pivotLearners: []`), so `cleanHanziAdoption` and `pivotChurnCohort` (`apps/backend/src/modules/telemetry/services/kpiReport.ts:129-130`) report insufficient. The pivot module already reads learner state through `PivotRepository` (`apps/backend/src/modules/pivot/repositories/PivotRepository.ts`: `findPhaseGateByUser`, `findAudioSpokenWordEvidence`).

### Acceptance criteria

- [ ] A read adapter supplies `pivotLearners` to the KPI report from `PivotRepository`, read-only.
- [ ] On seeded fixtures on a disposable database, the two pivot tiles return a value (AC4 of 47).
- [ ] An empty cohort returns 0, not an error (47 AC4 kept).
- [ ] The adapter adds no write path and no event type (47 clause 7). It returns no PII.
- [ ] The KPI route stays admin-guarded (`GET /v1/admin/telemetry/kpis`).

### Rules

- Owner: epic 47, reopened 2026-12-22. Epic 40 is not reopened for this.
- Integration tests run against the disposable `DATABASE_URL` only.

## Verification

| Command                                                  | Result                  |
| -------------------------------------------------------- | ----------------------- |
| `npm run test:full --workspace=@mandarin/backend`        | planned                 |
| `npm run test:integration --workspace=@mandarin/backend` | planned (disposable DB) |

## Status

- Commits: none yet.
- Not done / limitations: planned. 48-6 depends on this story.
