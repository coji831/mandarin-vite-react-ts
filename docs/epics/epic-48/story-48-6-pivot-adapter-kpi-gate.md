---
purpose: "Story 48-6 - pivot learner-state adapter consumed by the KPI report, and the KPI gate runner that holds the rollout on the 47 stop signal"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-6: Pivot adapter and KPI gate runner

**Status:** planned

## Requirement

**As a** platform owner, **I want** the rollout gate to read its stop signal from the 47 KPI report and the pivot tiles to show real values, **so that** no rollout step depends on a manual judgement.

This story consumes 47-12 (the pivot learner-state read adapter, reopened in epic 47) and 47-G2 (the volume harness, p95 at or under 1 s at 10^6 rows). Today `KpiReportService` passes an empty `pivotLearners` list (`apps/backend/src/modules/telemetry/services/KpiReportService.ts:78`).

### Acceptance criteria

- [ ] The gate runner reads the 47 `KpiReport` and returns hold or proceed for each cohort step (10%, 50%, 100%).
- [ ] The runner holds the step while the report is loading and on any failed CR or PS row (recommended default).
- [ ] The KPI read meets the 47-G2 volume gate before the 10% step.

### Rules

- The gate reads 47 metrics only. No second metric source is added.
- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Verification

| Command                                                  | Result                  |
| -------------------------------------------------------- | ----------------------- |
| `npm run test:integration --workspace=@mandarin/backend` | planned (disposable DB) |
| `npm run test:full --workspace=@mandarin/backend`        | planned                 |

## Status

- Commits: none yet.
- Not done / limitations: planned. Blocked until 47-12 and 47-G2 are completed.
