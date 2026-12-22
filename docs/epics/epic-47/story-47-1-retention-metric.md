---
purpose: "Story 47-1: week-2 registered retention definition and pure functions, with zero-denominator handling and pinned-time unit tests."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-1: Metric definitions and pure functions

**Status:** completed

## Requirement

**As an** admin, **I want** week-2 registered retention computed from `account_registered` and activity events, **so that** the north star is measured by code, not estimated.

Week 2 is days 8 to 14 after `account_registered`. Active in week 2 means any `ActivityEvent` on those days. Decision D5 is cited only as the decision id.

### Acceptance criteria

- [ ] Pure function computes the share of registered learners active on days 8 to 14 (unit test with pinned time).
- [ ] Zero denominator returns value 0 with `insufficient: true` (unit test).
- [ ] Definition text is the same one recorded in the verification artifact (47-11).

### Rules

- No guest rows; no PII; no writes.
- Baseline: the 10% cohort's week-1 retention is recorded, no launch gate.

## Verification

| Command                                                    | Result                                                                                                                                                                               |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run format:check` (gate 1)                            | Story file and new module clean; 4 epic-47 planning docs from the plan commit (`README.md`, `story-47-1`, `story-47-2`, `story-47-10`) flagged as pre-existing, not reformatted here |
| `npm run lint` (gate 2)                                    | 0 errors; warnings are pre-existing, none in `apps/backend/src/modules/telemetry/`                                                                                                   |
| `npm run lint:css --workspace=@mandarin/frontend` (gate 3) | 0 errors, 6 pre-existing warnings; no stylesheet touched                                                                                                                             |
| `npm run build` (gate 4)                                   | Pass                                                                                                                                                                                 |
| `npm test` / `npm run test:changed:backend` (gate 5)       | Pass; `week2Retention.test.ts` 11/11 with pinned fixed timestamps                                                                                                                    |
| `npx vitest run src/modules/telemetry` (backend)           | 11 passed, 0 failed                                                                                                                                                                  |

## Status

- Commits: landed in the story's single commit (`feat(epic-47): week-2 registered retention metric (story 47-1)`).
- What landed: pure function `computeWeek2RegisteredRetention` and constants (`MILLIS_PER_DAY`, `WEEK2_FIRST_DAY`, `WEEK2_LAST_DAY`) in `apps/backend/src/modules/telemetry/services/week2Retention.ts`, barrel `apps/backend/src/modules/telemetry/index.ts`, unit tests in `services/__tests__/week2Retention.test.ts`.
- Not done / limitations: no Nest module or route (47-9); no repository read (47-3); the definition text is in the code doc comment and must be copied into the verification artifact (47-11). The function does not check cohort maturity against `now`; a learner registered less than 14 days ago has an unfinished week 2 and is counted as inactive until it closes. Story 47-11 or the reports page should decide whether to filter on maturity.
