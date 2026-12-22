---
purpose: "Story 47-4: pivot metrics — clean-hanzi adoption around the threshold, reveal-tap rate, and the month 3-4 churn cohort keyed on pivot state."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-4: Pivot metrics

**Status:** completed

## Requirement

**As an** admin, **I want** pivot adoption, the reveal-tap rate and the churn cohort computed from fixtures, **so that** the pivot's effect is data rather than assumption.

`PIVOT_MASTERED_SPOKEN_MIN` is read from `GATE_THRESHOLDS` in `apps/backend/src/config/gate-thresholds.ts`.

### Acceptance criteria

- [x] `PIVOT_MASTERED_SPOKEN_MIN` read from `GATE_THRESHOLDS` and asserted in [200, 300].
- [x] Clean-hanzi adoption and reveal-tap rate (`pinyin_reveal_logged`) computed on fixtures.
- [x] Month 3-4 churn cohort keyed on pivot state returns a number on seeded fixtures.
- [x] Empty cohort returns 0, not an error (AC4).

### Rules

- Open question: exact threshold value. The test asserts the band, not the value.

## Verification

| Command                                           | Result                                                            |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| `npm run format:check:changed`                    | pass (2 changed files, both formatted)                            |
| `npm run lint`                                    | pass (0 errors; 32 pre-existing warnings)                         |
| `npm run build`                                   | pass                                                              |
| `npm test`                                        | pass (srs-core 16 tests, changed scope)                           |
| `npm run test:changed:backend`                    | pass (telemetry module: 37 tests across 3 files, incl. 47-4 file) |
| `npm run typecheck --workspace=@mandarin/backend` | pass                                                              |

## Status

- Status: `completed`. Pure functions in `apps/backend/src/modules/telemetry/services/pivotMetrics.ts`: clean-hanzi adoption, reveal-tap rate, and the month 3-4 churn cohort keyed on pivot state. Threshold read from `GATE_THRESHOLDS`, band asserted in [200, 300]. Empty denominators return 0 with `insufficient: true`.
- Commits: see the story commit `feat(epic-47): pivot metrics (story 47-4)`.
- Not done / limitations: no route or repository wiring (47-9). Pivot predicate is restated in telemetry (no cross-module import), so drift is only caught by review. Churn window (days 60 to 120 after acknowledgment) and the reveal-tap denominator (`review_rating` events) are working definitions; the epic does not fix them.
