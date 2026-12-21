---
purpose: "Story 46-6 - score prediction from the latest completed mock (epic 46 AC2)"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-6: Score prediction per part (BE)

**Status:** completed

## Requirement

**As a** learner, **I want** a predicted score for each exam part, **so that** I know whether I am ready.

Owner default: predicted scaled score equals accuracy percent on the latest completed mock of that part, with a pass or not-yet band; no model in v1.

### Acceptance criteria

- [x] Prediction is a pure function of the latest completed attempt per part; no attempt returns an explicit `none` (empty state). Verify: unit test.
- [x] Band thresholds are constants with one locked fixture each. Verify: unit test.
- [x] Guest prediction is computed from the session-local attempt passed in the request; users from the stored attempt. Verify: integration test.

### Rules

- No LLM and no model; deterministic.
- Edge cases: no attempts, one attempt, incomplete attempt ignored.

## Verification

| Command                                                                              | Result                                                                          |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `npx vitest run src/modules/exam-prep src/modules/assistant src/nest` (apps/backend) | 53 files, 576 tests passed                                                      |
| `npm run test:full` (route set changed)                                              | backend 300 files / 3121 tests, frontend 271 / 2122, shared-utils 1 / 16 passed |
| `npm run format:check` (gate 1)                                                      | pass                                                                            |
| `npm run lint` (gate 2)                                                              | 0 errors, 32 warnings (same 32 before the change)                               |
| `npm run build` (gate 4)                                                             | pass                                                                            |
| `npm test` (gate 5)                                                                  | all projects passed                                                             |
| `npm run check:commit-message` (gate 21)                                             | run before commit, see below                                                    |

## Status

- Completed: `POST /v1/exam-prep/predictions` `{ level, attempts? }` (`OptionalAuthGuard`; `examPrepPredictions` in `ROUTE_PATTERNS`, OpenAPI, optional-auth inventory row). `predictScores` is pure: per part, the latest complete attempt at the level gives `predictedScore` (accuracy percent) and `band` (`pass` at 60 or above, else `not_yet`); no usable attempt gives `status: none`. A guest is predicted from the body `attempts`; a user from stored attempts (body ignored).
- Not done / limitations: a user's prediction reads the latest 50 stored attempts; no frontend consumer yet.
