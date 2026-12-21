---
purpose: "Story 45-06 — srs-core used in guestReviewSource: in-memory scheduling with default parameters, no persistence; the useReview.ts guest skip stays"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 45-06: Guest SRS

**Status:** planned

## Requirement

**As a** guest learner, **I want** my in-session review order to follow the same engine, **so that** the guest experience matches the signed-in one without storing anything.

Context: `apps/frontend/src/features/review/services/guestReviewSource.ts` is in-memory and session-local with no scheduling today; `useReview.ts` skips the server path for guests.

### Acceptance criteria

- [ ] `guestReviewSource` schedules through `@mandarin/srs-core` with `DEFAULT_PARAMS`. Verify: unit test on the guest source.
- [ ] Nothing is persisted for guests (no localStorage, no API call). Verify: test asserts no storage write and no request.
- [ ] The guest skip in `useReview.ts` for `review_rating` is unchanged. Verify: existing hook tests pass.
- [ ] The parity suite from 45-02 runs in the frontend workspace. Verify: the frontend run passes.

### Rules

- BM-1: persistence is the only lock; guests get in-session scheduling only (`docs/business/business-model.md`).
- No guest params row, no per-user fit, no network call.

## Verification

| Command | Result  |
| ------- | ------- |
| not run | planned |

## Status

- Commits: none yet.
- Not done / limitations: all of it; the story has not started.
