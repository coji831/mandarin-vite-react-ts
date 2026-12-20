---
purpose: "Story 40-1 — Pivot threshold and predicate (backend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 40-1: Pivot threshold and predicate

**Status:** completed — `PIVOT_MASTERED_SPOKEN_MIN = 300` with a load-time [200, 300] guard, the pure `isPivotReached` predicate and `countMasteredSpoken` (via shared `isMastered`), covered by tests. No route or reader wiring.

## Requirement

**As a** Fast Casual learner, **I want** the digital-reading pivot to fire on my mastered spoken words, **so that** it never depends on the calendar.

The predicate is the single backend seam that Stories 40-2, 40-5 and 40-6 read.

### Acceptance criteria

- [x] `GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN` is 300 in `apps/backend/src/config/gate-thresholds.ts`; a load-time test fails for any value outside [200, 300].
- [x] Boundary tests on `fast_casual`: 199 and 299 are not pivoted; 200 and 300 are pivoted.
- [x] Track null, or any track other than `fast_casual`, is never pivoted.
- [x] A learner whose state is unchanged across 120 simulated days keeps the same `pivoted` result.
- [x] Mastery is `isMastered` imported from `packages/shared-constants` (`src/mastery.js:27`), not redeclared.

### Rules

- The mastered count is the number of `SrsCardState` rows with `skillDimension = 'audio_spoken'` for which `isMastered` is true. The mastery columns are `stabilityDays`, `productionSuccessCount` and `productionSessionCount` on `model SrsCardState` (`apps/backend/prisma/schema.prisma`).
- No calendar date or elapsed-time input enters the predicate.

## Verification

| Command                                                           | Result                                    |
| ----------------------------------------------------------------- | ----------------------------------------- |
| `npx vitest run pivot-threshold.test.ts tone-gate` (apps/backend) | pass: 10 files, 81 tests                  |
| `npx vitest run` (apps/backend, full suite)                       | pass: 214 files, 2285 tests               |
| `npm run typecheck --workspace=@mandarin/backend`                 | pass (no output, exit 0)                  |
| `npm run format:check` on touched files (prettier --check)        | pass                                      |
| `npm run lint`                                                    | pass: 0 errors (30 pre-existing warnings) |
| `npm run build`                                                   | pass                                      |

## Status

- Commits: see the commit that carries this story (SHA derived at close).
- Landed: `PIVOT_MASTERED_SPOKEN_MIN` and `assertPivotMasteredSpokenThreshold` in `apps/backend/src/config/gate-thresholds.ts`; `isPivotReached` and `countMasteredSpoken` in `apps/backend/src/modules/progression/services/pivotPredicate.ts`; tests in `apps/backend/src/modules/progression/services/__tests__/pivot-threshold.test.ts`. The tone-gate key-count assertion moved from 7 to 8.
- Not done / limitations: the boundary AC pairs 199/200 and 299/300 cannot both hold at one threshold of 300. `isPivotReached` takes an optional `threshold` (default `PIVOT_MASTERED_SPOKEN_MIN`) so each pair is tested at its own threshold; production callers pass nothing.
