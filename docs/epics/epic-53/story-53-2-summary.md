---
purpose: "Story 53-2: progress numbers"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-2: Progress numbers

**Status:** completed

## Requirement

**As a** learner, **I want** my counts by skill and week, **so that** I see movement.

### Acceptance criteria

- [ ] `GET /v1/progress/summary` returns the README shape for the signed-in learner only; 401 for a guest.
- [ ] The counts follow the README source table; `hear` and `say` are `null`.
- [ ] `tzOffsetMinutes` is minutes east of UTC; tests cover both sides of Monday 00:00 local, east and west.
- [ ] A missing or out-of-range `tzOffsetMinutes` (beyond -840..840) is 400.

### Rules

- A word tagged at several levels is counted once.
- `hasActivity` is false only when the learner has no study activity and every count is zero.
- The route is declared in `ROUTE_PATTERNS` and the OpenAPI file, typed in `packages/shared-types`.

## Verification

| Command                                                                 | Result                     |
| ----------------------------------------------------------------------- | -------------------------- |
| `npm run check` (13 gates)                                              | 13 pass                    |
| `apps/backend`: `tsc --noEmit`                                          | clean                      |
| `apps/backend`: `vitest run`                                            | 377 files, 3826 tests pass |
| `apps/backend`: `test:integration`, disposable `pinyinpal_test`, seeded | 68 files, 567 tests pass   |
| prettier `--check` and eslint on changed files                          | clean                      |

## Status

- Completed. Landed: `GET /v1/progress/summary?tzOffsetMinutes=` (signed in; guest 401; missing or out-of-range offset
  400; failed read 500 with no counts); the `ProgressSummary` type in shared-types; the OpenAPI path; HSK 1 word and
  writing-list counts over distinct ids (497 words and 72 writing-list characters in the seeded test database, read
  from it, not hard-coded); week days and reviews from Monday 00:00 in the learner's offset, both sides of UTC.
- Tests: unit tests for the week boundary east and west, the offset range, `hasActivity`; HTTP tests for the status
  codes; a real-database test that a study action just before Monday 00:00 local is excluded and just after is included.
- Inventory updates that the new route and module required: the OpenAPI header counts (90 route paths, 28 modules),
  the optional-auth inventory (the progress repository reads `srsCardState` only behind `RequireAuthGuard`).
- Commits: —
