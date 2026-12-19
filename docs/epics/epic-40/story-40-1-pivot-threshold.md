---
purpose: "Story 40-1 — Pivot threshold and predicate (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 40-1: Pivot threshold and predicate

**Status:** planned

## Requirement

**As a** Fast Casual learner, **I want** the digital-reading pivot to fire on my mastered spoken words, **so that** it never depends on the calendar.

The predicate is the single backend seam that Stories 40-2, 40-5 and 40-6 read.

### Acceptance criteria

- [ ] `GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN` is 300 in `apps/backend/src/config/gate-thresholds.ts`; a load-time test fails for any value outside [200, 300].
- [ ] Boundary tests on `fast_casual`: 199 and 299 are not pivoted; 200 and 300 are pivoted.
- [ ] Track null, or any track other than `fast_casual`, is never pivoted.
- [ ] A learner whose state is unchanged across 120 simulated days keeps the same `pivoted` result.
- [ ] Mastery is `isMastered` imported from `packages/shared-constants` (`src/mastery.js:27`), not redeclared.

### Rules

- The mastered count is the number of `SrsCardState` rows with `skillDimension = 'audio_spoken'` for which `isMastered` is true. The mastery columns are `stabilityDays`, `productionSuccessCount` and `productionSessionCount` on `model SrsCardState` (`apps/backend/prisma/schema.prisma`).
- No calendar date or elapsed-time input enters the predicate.

## Verification

| Command                            | Result            |
| ---------------------------------- | ----------------- |
| `npm run test` (apps/backend)      | not run (planned) |
| `npm run typecheck` (apps/backend) | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none recorded.
