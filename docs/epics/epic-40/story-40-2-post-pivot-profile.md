---
purpose: "Story 40-2 — Post-pivot band profile (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 40-2: Post-pivot band profile

**Status:** planned

## Requirement

**As a** pivoted Fast Casual learner, **I want** my queue to shift to 65-70% listening and speaking, 30-35% reading and typing, and 0% writing, **so that** digital reading takes its share without any handwriting.

The pre-pivot composition is unchanged.

### Acceptance criteria

- [ ] A post-pivot profile of 65-70 / 30-35 / 0 exists and is selected only when `pivoted` is true (Story 40-1).
- [ ] The 80 / 20 / 0 profile in `apps/backend/src/modules/study/services/band-allocator.ts` (lines 79-84) is unchanged.
- [ ] The writing band is 0 in both profiles.
- [ ] A separate post-pivot bounds constant sits beside `FAST_CASUAL_BAND_BOUNDS` (`packages/shared-constants/src/study.js:33`); the existing bounds are not changed.

### Rules

- `FAST_CASUAL_BAND_BOUNDS` (0.75-0.85 / 0.15-0.25 / 0) cannot hold 65-70 / 30-35. Reusing it would fail the allocator's bound check. Finding recorded at planning, 2026-12-20.

## Verification

| Command                                    | Result            |
| ------------------------------------------ | ----------------- |
| `npm run test` (apps/backend)              | not run (planned) |
| `npm run test` (packages/shared-constants) | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none recorded.
