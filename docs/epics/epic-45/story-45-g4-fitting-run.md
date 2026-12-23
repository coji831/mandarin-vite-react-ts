---
purpose: "Story 45-G4 - fitting batch run against a disposable database with at least 400 review_rating fixtures, producing a source='fitted' UserSrsParams row (gap 5, 45 AC5)"
status: completed
last-verified: 2026-12-22
type: story
---

# Story 45-G4: Fitting run

**Status:** completed

## Requirement

**As a** platform owner, **I want** the fitting batch run once on a database, **so that** 45 AC5 is proven by a `source = 'fitted'` row and not only by unit tests.

The batch is `npm run script:fit-srs-params --workspace=@mandarin/backend`, which runs `npx tsx scripts/dev/fit-srs-params.ts` (`apps/backend/package.json:44`). It selects users at the review floor (about 400 reviews) and calls `SrsFittingService.fitUserIfDue`. The `UserSrsParams` model has `source` (default `"default"`), `fittedAt` and `reviewCountAtFit`.

### Acceptance criteria

- [x] At least 2000 `review_rating` fixture events (the `MIN_REVIEWS_FOR_FIT` floor; the earlier "400" wording was stale) exist for one user on the disposable database. Seeded: 2400 events for `srs-fit-fixture-user` by `scripts/dev/seed-srs-fit-fixtures.ts`.
- [x] The batch runs with `NODE_ENV=production` and an explicit `DATABASE_URL`, per the 45 ops prerequisite. The run goes through `npm run db:test:run`, which sets both from the guarded `TEST_DATABASE_URL`.
- [x] A `UserSrsParams` row with `source = 'fitted'` is observed afterward (45 AC5). Observed on the test branch 2026-12-22.
- [x] 45 README named gap 5 and the AC5 box are updated with the run reference (AC5 box stays unticked for named gap 2).

### Rules

- Scheduling the batch in production is owner operations and is outside this plan.
- The disposable database is never the shared dev database.

## Verification

| Command                                                                                                                                         | Result                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run scripts/__tests__/test-database-target.test.ts` (apps/backend)                                                                  | PASS: 5 of 5 (guard: returns the test URL, refuses unset or equal values, never prints the value)                                     |
| `npm run db:test:run -- scripts/dev/seed-srs-fit-fixtures.ts` (apps/backend, test branch)                                                       | `seeded SRS fit fixtures: user srs-fit-fixture-user, review_rating events 2400 (floor 2000)`                                          |
| `npm run db:test:run -- scripts/dev/fit-srs-params.ts` (apps/backend, test branch, `NODE_ENV=production` and `DATABASE_URL` set by the wrapper) | `user srs-fit-fixture-user: fitted (reviews 2400)`; `fit batch done: candidates 1, fitted 1, not-due 0, rejected 0, failed 0`; exit 0 |
| `npm run db:test:run -- scripts/verify/query.ts <srs-fit-check.sql>` (read-only query of `UserSrsParams`, test branch)                          | one row: `source` `fitted`, `fsrsVersion` `fsrs-6`, `reviewCountAtFit` 2400, `has_fitted_at` true, `has_weights` true                 |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                               | PASS (`tsc --noEmit`, no output)                                                                                                      |
| `npm run test:full --workspace=@mandarin/backend`                                                                                               | PASS: 325 files, 3328 tests                                                                                                           |

Run the batch against the disposable branch only. The wrapper refuses when `TEST_DATABASE_URL` is unset or equal to `DATABASE_URL`.

## Status

- Commits: the 45-G4 commit (`feat(epic-45): run the SRS fitting batch against the test database`).
- Landed: test-branch wrapper `db:test:run` with a unit-tested guard; fixture seed; one fitting batch run with a `source = 'fitted'` row observed.
- Not done / limitations: the scheduled production run is owner ops and out of scope. The Linux binding (named gap 2) is a separate open item.
