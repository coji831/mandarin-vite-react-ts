---
purpose: "Story 48-5 - ADR-06 tests: flags evaluated at the API/router; telemetry non-blocking except review_rating, which rolls the review back on failure"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 48-5: ADR-06 tests

**Status:** completed (3 of 3 AC ticked on 2026-12-23)

## Requirement

**As a** platform owner, **I want** tests that prove the ADR-06 clauses, **so that** the flag and telemetry rules are enforced by code and not only by the binding text.

The ADR-06 clause is recorded in the epic 48 binding Decisions: `review_rating` is written inside the SRS write transaction through `ActivityService.recordWithin(tx)`, and a failing write rolls the review back. All other telemetry is non-blocking. Flags are evaluated at the API or router. The existing failing-write test is `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts:615`.

### Acceptance criteria

- [x] A test shows a client-side flag change does not unlock a flagged surface. Evidence: the 48-4 suites (see Verification) cover a client-supplied flag header, query string, cookie, body and user id. The DB-backed suite is `apps/backend/tests/integration/feature-flag-evaluation.test.ts` and the HTTP router suite is `apps/backend/src/modules/release-flags/__tests__/release-flag-router.test.ts`. No case was missing, so no new case was added.
- [x] A test shows a failing `review_rating` write rolls the review back. Evidence: the unit test `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts` at line 605 (the failing `recordWithin` mock is at line 615), and the real-database rollback test `apps/backend/tests/integration/review-rating-rollback.test.ts` (from 45-G3).
- [x] A test shows a slow or failing telemetry sink does not fail or slow a non-`review_rating` request. Evidence: `apps/backend/src/modules/activity/__tests__/activity-sink-non-blocking.http.test.ts` (new). A probe route on a real Nest app calls the real `ActivityService.record`; the sink is a fake that rejects, or never settles. Each request returns 200 inside a 200 ms budget. The sink failure is logged. The probe awaits the value `record` returns, so the test fails if the sink is awaited (checked by a temporary mutation, reverted).

### Rules

- Do not change the same-transaction `review_rating` write path. It is the decision recorded in epic 32.

## Verification

| Command                                                                                                                                                                                      | Result                                                                                                                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/review/services/__tests__/ReviewService.test.ts` (apps/backend, unit)                                                                                            | `Test Files 1 passed (1)`, `Tests 74 passed (74)`, 0 skipped. Includes the failing-write rollback case at line 605 (`recordWithin` mock rejects at line 615). Writes nothing (no database). |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/review-rating-rollback.test.ts` (test branch)                                                   | `Test Files 1 passed (1)`, `Tests 1 passed (1)`, 0 skipped. Verbose: `rolls back the SrsCardState upsert and writes no ActivityEvent when the activity write fails`.                        |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/review-rating-rollback.test.ts tests/integration/feature-flag-evaluation.test.ts` (test branch) | `Test Files 2 passed (2)`, `Tests 8 passed (8)`, 0 skipped (rollback 1, flag evaluation 7).                                                                                                 |
| `npx vitest run src/modules/release-flags/__tests__/release-flag-router.test.ts src/modules/release-flags/__tests__/release-flag-evaluator.test.ts` (apps/backend, unit)                     | Included in the 3-file unit run: `Test Files 3 passed (3)`, `Tests 94 passed (94)` with ReviewService.                                                                                      |
| `npx vitest run src/modules/activity/__tests__/activity-sink-non-blocking.http.test.ts` (apps/backend, unit)                                                                                 | `Test Files 1 passed (1)`, `Tests 4 passed (4)`, 0 skipped.                                                                                                                                 |
| Mutation check: `ActivityService.record` changed to return the write promise, probe awaits it                                                                                                | 2 of 4 failed (`a sink that never settles ...`, `a burst of requests ...`) with the 2 s hang ceiling. The file was restored and `git status` shows no change to `ActivityService.ts`.       |
| `npm run typecheck` (apps/backend)                                                                                                                                                           | Pass (exit 0, no output)                                                                                                                                                                    |
| `npx eslint` on the new test file (apps/backend)                                                                                                                                             | Pass (no output)                                                                                                                                                                            |

## Status

- Commits: the 48-5 commit `test(epic-48): prove ADR-06 telemetry and flag clauses` on `epic-48-release-readiness` (SHA derived by `epic:close`).
- Landed: the AC3 HTTP test for non-blocking telemetry sinks. AC1 and AC2 are cited from the 48-4 and 45-G3 evidence, which passes unchanged.
- Not done / limitations: none for 48-5. The 200 ms budget is a local in-process bound, not a production latency target.
