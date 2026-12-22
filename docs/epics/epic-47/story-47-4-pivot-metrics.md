---
purpose: "Story 47-4: pivot metrics — clean-hanzi adoption around the threshold, reveal-tap rate, and the month 3-4 churn cohort keyed on pivot state."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-4: Pivot metrics

**Status:** planned

## Requirement

**As an** admin, **I want** pivot adoption, the reveal-tap rate and the churn cohort computed from fixtures, **so that** the pivot's effect is data rather than assumption.

`PIVOT_MASTERED_SPOKEN_MIN` is read from `GATE_THRESHOLDS` in `apps/backend/src/config/gate-thresholds.ts`.

### Acceptance criteria

- [ ] `PIVOT_MASTERED_SPOKEN_MIN` read from `GATE_THRESHOLDS` and asserted in [200, 300].
- [ ] Clean-hanzi adoption and reveal-tap rate (`pinyin_reveal_logged`) computed on fixtures.
- [ ] Month 3-4 churn cohort keyed on pivot state returns a number on seeded fixtures.
- [ ] Empty cohort returns 0, not an error (AC4).

### Rules

- Open question: exact threshold value. The test asserts the band, not the value.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
