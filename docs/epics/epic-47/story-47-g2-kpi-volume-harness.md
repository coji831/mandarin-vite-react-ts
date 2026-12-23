---
purpose: "Story 47-G2 - whole-log KPI volume harness: 10^6 ActivityEvent rows, p95 at or under 40 s (carry-forward b, owner decision 2 raised the threshold from 1 s)"
status: completed
last-verified: 2026-12-22
type: story
---

# Story 47-G2: KPI read volume harness

**Status:** completed: the volume gate threshold is 40 s (owner decision 2); the measured p95 passes it

## Requirement

**As a** platform owner, **I want** the KPI aggregate measured at production volume, **so that** the release gate knows the report is fast enough before the 10% step.

`TelemetryReadRepository.listActivityEvents` (`apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts:167`) reads the whole activity log for each KPI request. The owner threshold is p95 at or under 40 s at 10^6 rows (owner decision 2, 2026-12-22; the first threshold of 1 s, recorded 2026-12-22, was raised for now because the metric does not matter yet). The index is epic 32's: no index is added in 47.

### Acceptance criteria

- [x] A harness seeds 10^6 `ActivityEvent` rows on the disposable database. Observed in the first run: `seeded volume rows: 1000000 (target 1000000) in 15.2 s`; in the re-run: `seeded volume rows: 1000000 (target 1000000) in 17.4 s` (batched `generate_series` inserts, December 2026 partition).
- [x] The KPI report p95 is measured and recorded against the threshold. First run at the 1 s threshold: `whole-log KPI report ms: min 15185, median 20114, p95 29829, max 32711`; `threshold p95 <= 1000 ms: FAIL`. Re-run at the 40 s threshold: `whole-log KPI report ms: min 15957, median 23356, p95 29958, max 31896`; `threshold p95 <= 40000 ms: PASS`. Whole log at measurement: 1002595 rows.
- [x] The index is not changed in 47. The 1 s run showed p95 about 30 s at 10^6 rows, so an index request to epic 32 remains the follow-up if the 40 s threshold is tightened later. No index was added in 47.

### Rules

- The harness is a verification step. It is not a production path.
- Any runner the harness needs is declared through `add-a-gate`, not added silently.

## Verification

| Command                                                                                                                                                                                               | Result                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Command                                                                                                                                                                                               | Result                                                                                                                                                                                                                                                                      |
| -----------------------------------------------------------------------------------------------------------------                                                                                     | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------                     |
| `npm run db:test:run -- scripts/verify/kpi-volume-harness.ts` at the 1 s threshold (first run, before the threshold change)                                                                           | Seeded 1000000 rows in 15.2 s; whole log 1002595 rows. 30 runs: min 15185 ms, median 20114 ms, p95 29829 ms, max 32711 ms. `threshold p95 <= 1000 ms: FAIL`. Harness exit 1.                                                                                                |
| `npm run db:test:run -- scripts/verify/kpi-volume-harness.ts` at the 40 s threshold (re-run, test branch)                                                                                             | `seeded volume rows: 1000000 (target 1000000) in 17.4 s; whole ActivityEvent log: 1002595 rows`. `runs: 30`. `whole-log KPI report ms: min 15957, median 23356, p95 29958, max 31896`. `threshold p95 <= 40000 ms: PASS`. `cleaned up 1000000 volume rows`. Harness exit 0. |
| `npx tsc --noEmit` (apps/backend)                                                                                                                                                                     | PASS (no output)                                                                                                                                                                                                                                                            |
| `npx vitest run scripts/__tests__/test-database-target.test.ts scripts/__tests__/db-target-guard-scripts.test.ts scripts/__tests__/migrate-test-db.test.ts` (apps/backend, unit, no database contact) | PASS: 33 of 33. The harness refuses before any write unless run through `db:test:run` (wrapper marker set and `DATABASE_URL` names the `TEST_DATABASE_URL` database, compared by parsed target); spawn tests cover the hand-run and unset-target refusals                   |

## Status

- Commits: the 47-G2 commit (`test(epic-47): add whole-log KPI volume gate harness`) records the harness and the first result; the threshold change and the re-run are recorded in the commit `test(epic-47): raise the KPI volume gate to 40 s and record the run`.
- Landed: the timed harness (`scripts/verify/kpi-volume-harness.ts`), run on the Neon test branch only. The threshold is `P95_THRESHOLD_MS = 40_000` (owner decision 2). The 40 s re-run passes at p95 29958 ms.
- Not done / limitations: the index is unchanged (epic 32 owns it). The 1 s finding stays recorded as history. The harness runs through `db:test:run` and is not a `package.json` gate; declaring it as a gate goes through `add-a-gate`, not done here.
