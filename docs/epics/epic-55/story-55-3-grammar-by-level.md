# Story 55-3: Grammar patterns by level (backend)

**Status:** completed

## Requirement

**As a** learner preparing for HSK 1 or 2, **I want** the grammar patterns for my level listed, **so that** I can study
them in order.

### Acceptance criteria

- [x] `GET /v1/grammar/patterns?hskLevel=1` and `?hskLevel=2` return only patterns of that level (verify: backend HTTP test
      on the seed).
- [x] The route without `hskLevel` keeps its current behaviour (verify: existing grammar tests still pass).
- [x] An `hskLevel` other than 1 or 2 is rejected with the project's validation error format (verify: HTTP test).

### Rules

- The route already exists as `grammarPatterns` in `ROUTE_PATTERNS`; this story adds a query parameter, not a path.
- Data source is the grammar module's Prisma repository, as it is today.

## Verification

| Command                                                                  | Result                                                                                                       |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `npm run test` (in `apps/backend`)                                       | pass: 4 files, 56 tests                                                                                      |
| `npm run test:integration -- tests/integration/grammar-by-level.test.ts` | pass: 6 of 6 on the local `app_test` database (hskLevel 1 and 2 filter, unfiltered route, 400 for 3, 0, abc) |
| `npm run typecheck` (in `apps/backend`)                                  | pass                                                                                                         |
| `npm run lint`                                                           | pass: 0 errors (33 pre-existing warnings)                                                                    |
| `npm run build`                                                          | pass                                                                                                         |
| `npm run check`                                                          | pass: 14 of 14 gates                                                                                         |

## Status

- Commits: `GrammarService` accepts `hskLevel` only 1 or 2 (`VALIDATION_ERROR` otherwise); the controller returns the `{ code, message }` 400 envelope; unit tests and a new HTTP integration test on the seed cover AC1 to AC3.
- Not done / limitations: (1) The frontend grammar filter (`HSK_LEVELS` in `@mandarin/shared-constants`, shown as chips 1 to 6 in `GrammarFilterBar.tsx`) still offers levels 3 to 6, which now return 400. Restricting the chips to 1 and 2 belongs to story 55-10 (grammar by level page). (2) `GrammarRepository` keeps its exact-match `hskLevel` filter unchanged; only the service boundary narrowed.
