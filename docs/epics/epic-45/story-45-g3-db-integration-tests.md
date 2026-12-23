---
purpose: "Story 45-G3 - srs-params-persistence and review-rating-rollback integration tests run against a disposable database, not skipped (gap 4, 45 AC3)"
status: completed
last-verified: 2026-12-22
type: story
---

# Story 45-G3: Database integration tests for SRS params and rollback

**Status:** completed

## Requirement

**As a** platform owner, **I want** the `UserSrsParams` persistence round trip and the `review_rating` rollback proven against a real database, **so that** 45 AC3 and the ADR-06 rollback clause are evidenced, not only mocked.

The two tests are `apps/backend/tests/integration/srs-params-persistence.test.ts` and `apps/backend/tests/integration/review-rating-rollback.test.ts`. Both read the database URL through `getDatabaseUrl()`, which reads `TEST_DATABASE_URL`, throw when it is unset, and skip when the database does not answer a probe. A skip is not a pass.

### Acceptance criteria

- [x] Both tests run against a disposable database supplied through `TEST_DATABASE_URL` (the Neon `test` branch), and the run reports them as executed, not skipped.
- [x] The `UserSrsParams` row-level round trip is recorded (45 AC3).
- [x] The rollback test proves a failing `review_rating` write rolls the review back.
- [x] 45 README named gap 4 and the AC3 box are updated with the run reference (the box is ticked only when the run proves it). Done 2026-12-22 in the docs commit (`docs(epic-45): document the Neon test branch for integration tests`).

### Rules

- The disposable database is never the shared dev database. `tests/setup.ts` copies `TEST_DATABASE_URL` into `DATABASE_URL` for integration runs and refuses to run when the two are equal.
- The migrations for the test database are applied with `npm run db:test:migrate` (apps/backend), which uses `TEST_DATABASE_URL` only.
- The `TEST_DATABASE_URL` wording in the 45 README is superseded by this story's rules (the plan commit recorded `DATABASE_URL`; the test wiring now uses `TEST_DATABASE_URL`).

## Verification

Run on 2026-12-22 against the Neon `test` branch (`TEST_DATABASE_URL`), apps/backend.

| Command                                                                                                                | Result                                                                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run db:test:migrate` (apps/backend)                                                                               | pass: "migrating TEST_DATABASE_URL", 53 migrations found, "No pending migrations to apply."                                                                                                                                      |
| `npx vitest run --config vitest.integration.config.ts tests/integration/srs-params-persistence.test.ts` (apps/backend) | pass: 4 of 4 tests executed (AC3 retention round trip x3, AC5 fit round trip x1), 0 skipped                                                                                                                                      |
| `npx vitest run --config vitest.integration.config.ts tests/integration/review-rating-rollback.test.ts` (apps/backend) | pass: 1 of 1 test executed (rollback of SrsCardState upsert and ActivityEvent write), 0 skipped                                                                                                                                  |
| `npx vitest run scripts/__tests__/migrate-test-db.test.ts` (apps/backend, unit config)                                 | pass: 2 of 2 refusal branches (unset or empty `TEST_DATABASE_URL`; names the same database as `DATABASE_URL`, by parsed target, without printing the value)                                                                      |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend), full integration folder, before the fixes              | not green: Test Files 10 failed, 34 passed (44); Tests 18 failed, 350 passed (368). The failures were stale test doubles, stale SM-2 and clock expectations, a stale page-size cap, and shared guest-quota counters across runs. |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend), full integration folder, run 1 after the fixes         | pass: Test Files 44 passed (44); Tests 368 passed (368); 0 failed; 0 skipped                                                                                                                                                     |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend), full integration folder, run 2 after the fixes         | pass: Test Files 44 passed (44); Tests 368 passed (368); 0 failed; 0 skipped                                                                                                                                                     |
| `npm run format:check`, `npm run lint`, `npm run build`, `npm test` (repo root), Tier 1 for the backend test change    | pass: format exit 0; lint 0 errors (32 warnings, all in frontend files); build exit 0; `npm test` changed scope exit 0 (the integration folder is outside that scope)                                                            |

Skipped suites: none in the two green runs above, which set `RUN_DB_WRITE_TESTS=1`. Without that variable the seven write-test suites (`character-progress-projection`, `goal-router-preview`, `goal-router`, `learner-track`, `reader-known-words`, `srs-word-dimensions`, `tone-gate-seed`) skip on the `writesAllowed` opt-in, not on a missing database.

## Status

- Commits: `test(epic-45): run real-DB integration tests against TEST_DATABASE_URL` (the story commit), then `test(epic-45): fix stale clock and page-size expectations in integration` (the integration fixes).
- Landed: `getDatabaseUrl()` reads `TEST_DATABASE_URL`; `tests/setup.ts` binds `DATABASE_URL` to it for integration runs and refuses when equal or unset; `npm run db:test:migrate` runs `prisma migrate deploy` against it only; the two story suites execute and pass 5 of 5. The setup guard is covered by `scripts/__tests__/migrate-test-db.test.ts` and by a stubbed-URL adjustment to `src/shared/config/__tests__/root-env-loading.test.ts`, which imports the setup with the integration flag set.
- Full integration suite: green against `TEST_DATABASE_URL` with `RUN_DB_WRITE_TESTS=1` in two consecutive runs (44 files, 368 tests, 0 skipped). The fixes are in the commit `test(epic-45): fix stale clock and page-size expectations in integration`. The fixes cover the clock and page-size tests, the stale ActivityService test doubles, the stale SM-2 interval expectations (FSRS per Story 45-04), the stale `fastCasual` null expectation (Story 38-5), and the per-IP guest quota counters shared across runs.
- Limitations: none for this story. The 45 README AC3 box and gap 4 were updated on 2026-12-22 with a correction note. The Linux binding and Node 24 gaps remain with stories 45-G1 and 45-G2.
