---
purpose: "Story 45-06 — srs-core used in guestReviewSource: in-memory scheduling with default parameters, no persistence; the useReview.ts guest skip stays"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 45-06: Guest SRS

**Status:** completed

## Requirement

**As a** guest learner, **I want** my in-session review order to follow the same engine, **so that** the guest experience matches the signed-in one without storing anything.

Context: `apps/frontend/src/features/review/services/guestReviewSource.ts` is in-memory and session-local with no scheduling today; `useReview.ts` skips the server path for guests.

### Acceptance criteria

- [x] `guestReviewSource` schedules through `@mandarin/srs-core` with `DEFAULT_PARAMS`. Verify: unit test on the guest source.
- [x] Nothing is persisted for guests (no localStorage, no API call). Verify: test asserts no storage write and no request.
- [x] The guest skip in `useReview.ts` for `review_rating` is unchanged. Verify: existing hook tests pass.
- [x] The parity suite from 45-02 runs in the frontend workspace. Verify: the frontend run passes.

### Rules

- BM-1: persistence is the only lock; guests get in-session scheduling only (`docs/business/business-model.md`).
- No guest params row, no per-user fit, no network call.

## Verification

| Command                                           | Result                                                               |
| ------------------------------------------------- | -------------------------------------------------------------------- |
| `npm run format:check`                            | pass, all matched files                                              |
| `npm run lint`                                    | 0 errors, 32 warnings (pre-existing frontend)                        |
| `npm run lint:css --workspace=@mandarin/frontend` | 0 errors, 6 warnings                                                 |
| `npm run build`                                   | pass (srs-core and frontend)                                         |
| `npm test`                                        | pass, 16 tests (changed scope)                                       |
| `npm run test:parity`                             | pass, exit 0 (BE + FE, frontend 8 tests)                             |
| `npm run test:full`                               | pass, 285 + 270 + 1 files, 5141 tests (3005 + 2120 + 16), 0 failures |
| `npm run check:closure`                           | pass                                                                 |
| `npm run check:spine-parity`                      | pass                                                                 |
| guestReviewSource.test.ts                         | 14 pass (6 new in-session scheduling tests)                          |

## Status

- Commits: see the commit that adds this story (`feat(epic-45): schedule guest reviews in-session with srs-core (45-06)`).
- Landed: `guestReviewSource` schedules in memory through `@mandarin/srs-core` with `DEFAULT_PARAMS`; `recordGuestRating` accepts `again|good|easy` only; `orderGuestItemsByDue` and `resetGuestSchedule` added. No storage write, no request.
- Not done / limitations: `useReview.ts` is unchanged, so the guest rating path does not yet call `recordGuestRating`; wiring it is a follow-up. Browser run not done. `check:commit-message` runs after the commit.
