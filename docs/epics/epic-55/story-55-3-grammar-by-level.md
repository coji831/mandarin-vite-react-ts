# Story 55-3: Grammar patterns by level (backend)

**Status:** completed

## Requirement

**As a** learner preparing for HSK 1 or 2, **I want** the grammar patterns for my level listed, **so that** I can study
them in order.

### Acceptance criteria

- [x] `GET /v1/grammar/patterns?hskLevel=1` through `?hskLevel=6` return only patterns of that level (verify: backend HTTP test
      on the seed).
- [x] The route without `hskLevel` keeps its current behaviour (verify: existing grammar tests still pass).
- [x] An `hskLevel` other than an integer 1 to 6 is rejected with the project's validation error format (verify: HTTP test).

### Rules

- The route already exists as `grammarPatterns` in `ROUTE_PATTERNS`; this story adds a query parameter, not a path.
- Data source is the grammar module's Prisma repository, as it is today.

## Verification

| Command                                                                  | Result                                                                                                             |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `npm run env:doctor`                                                     | confirmed `TEST_DATABASE_URL` is LOCAL `localhost:5434/app_test`                                                   |
| `npm run test` (in `apps/backend`)                                       | pass: 4 files, 62 tests                                                                                            |
| `npm run test:integration -- tests/integration/grammar-by-level.test.ts` | pass: 11 of 11 on the local `app_test` database (hskLevel 1 to 6 filter, unfiltered route, 400 for 0, 7, 1.5, abc) |
| `npm run typecheck` (in `apps/backend`)                                  | pass                                                                                                               |
| `npm run lint`                                                           | pass: 0 errors (33 pre-existing warnings)                                                                          |
| `npm run build`                                                          | pass                                                                                                               |
| `npm run check`                                                          | pass: 14 of 14 gates                                                                                               |

## Status

- Commits: `GrammarService` accepts `hskLevel` as an integer from 1 to 6 (`VALIDATION_ERROR` otherwise), restoring the range existing grammar screens use; the controller returns the `{ code, message }` 400 envelope; unit tests and the HTTP integration test on the seed cover AC1 to AC3.
- Not done / limitations: (1) The grammar endpoint offers HSK 1 to 6 again; the grammar page chips in story 55-10 are unaffected. (2) `GrammarRepository` keeps its exact-match `hskLevel` filter unchanged. (3) The seed has patterns only for levels 1 to 4; levels 5 and 6 return an empty list.
