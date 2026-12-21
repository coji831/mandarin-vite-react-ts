---
purpose: "Story 45-06 — srs-core used in guestReviewSource: in-memory scheduling with default parameters, no persistence; useReview.ts feeds guest ratings to it (AC3 amended 2026-12-21)"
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
- [x] `useReview.ts` calls `recordGuestRating` for guests (amended 2026-12-21). The original lock that kept `useReview.ts` unchanged is lifted by this change so the guest rating reaches srs-core scheduling. Reason: without the call the in-session scheduling in `guestReviewSource` was never fed by a real rating. Still no `reviewService` call, no fetch and no storage write for guests. Verify: `useReview.guest.test.tsx` (one call with `item.id` and the grade, no fetch, no storage); `useReview.test.tsx` authenticated path unchanged and passing.
- [x] The parity suite from 45-02 runs in the frontend workspace. Verify: the frontend run passes.

### Rules

- BM-1: persistence is the only lock; guests get in-session scheduling only (`docs/business/business-model.md`).
- No guest params row, no per-user fit, no network call.

## Verification

| Command                                           | Result                                                                                  |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run format:check`                            | pass, all matched files                                                                 |
| `npm run lint`                                    | 0 errors, 32 warnings (pre-existing frontend)                                           |
| `npm run lint:css --workspace=@mandarin/frontend` | 0 errors, 6 warnings                                                                    |
| `npm run build`                                   | pass, exit 0 (srs-core and frontend)                                                    |
| `npm test`                                        | pass, exit 0 (changed scope)                                                            |
| `npm run test:parity`                             | pass, 8 tests (BE + FE)                                                                 |
| `npm run test:full`                               | pass, 288 + 271 + 16 files, 3022 + 2122 + 16 tests, 0 failures                          |
| `npm run design-audit`                            | exit 1, 276 errors / 405 warnings repo-wide (KF-006 class); 0 findings in touched files |
| `useReview.guest.test.tsx`                        | 2 pass (guest call once with item.id and grade; no fetch, no storage write)             |
| `useReview.test.tsx` (authenticated)              | unchanged, pass                                                                         |

## Status

- Commit: `8e37ab82`.
- Landed: `guestReviewSource` schedules in memory through `@mandarin/srs-core` with `DEFAULT_PARAMS`; `recordGuestRating` accepts `again|good|easy` only; `orderGuestItemsByDue` and `resetGuestSchedule` added. No storage write, no request.
- Amended 2026-12-21: `useReview.ts` now calls `recordGuestRating(item.id, rating)` for guests; the authenticated path is unchanged. Session tallies unchanged.
- Not done / limitations: browser run not done (unit and hook tests only). `check:commit-message` is verified after the commit.
