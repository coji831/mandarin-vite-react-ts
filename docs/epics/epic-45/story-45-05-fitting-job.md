---
purpose: "Story 45-05 — backend FSRS parameter fitting job via @open-spaced-repetition/binding, ~400-review floor, monthly or at review-count doubling, 21-finite-weight validation, persists UserSrsParams with source fitted"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 45-05: Fitting job

**Status:** planned

## Requirement

**As a** learner with enough review history, **I want** my FSRS parameters fitted to my own reviews, **so that** my schedule reflects how I actually remember.

Context: fitting inputs are the `review_rating` events from epic 32 plus `UserSrsParams`. The binding text names `@open-spaced-repetition/binding` as the optimizer.

### Acceptance criteria

- [ ] The job runs only for users with at least about 400 `review_rating` events; below that it does nothing. Verify: test under and over the floor.
- [ ] It runs monthly or when the review count doubles since the last fit. Verify: scheduling test with fixture timestamps.
- [ ] The fitted weights must be 21 finite numbers, or the previous params are kept. Verify: invalid-output tests.
- [ ] A successful fit persists `UserSrsParams` with `source = 'fitted'`. Verify: a fixture run writes the row.
- [ ] Platform support is checked and recorded before the story closes (see Status). Verify: the Windows and CI binary load is run and its result written here.

### Rules

- Check support first: the package at version 0.6.3 publishes prebuilt `win32-x64-msvc` and `linux-x64-gnu`/`musl` binaries, and declares `engines.node >=24`; the repo declares `>=24` too. The Windows load and the CI load are still to be run in this story.
- The job runs outside the request path; a schedule call never waits on it.
- No from-scratch fitter.

## Verification

| Command | Result  |
| ------- | ------- |
| not run | planned |

## Status

- Commits: none yet.
- Platform check (recorded 2026-12-21, registry only): `@open-spaced-repetition/binding@0.6.3` ships `win32-x64-msvc`, `linux-x64-gnu`, `linux-x64-musl` binaries; `engines.node >=24`, matching the repo. Not yet loaded on this machine or in CI.
- Not done / limitations: all of it; the story has not started.
