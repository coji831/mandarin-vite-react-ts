---
purpose: "Story 51-2: daily step list seam and GET route with the time-estimate rule"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-2: Daily step list and route

**Status:** planned

## Requirement

**As a** learner, **I want** one list of what is due today with an estimate, **so that** Start knows what to run.

The nearest existing source is `GET /v1/assistant/daily-plan` (`ROUTE_PATTERNS.assistantDailyPlan`, served by
`apps/backend/src/modules/assistant/nest/assistant-nest.controller.ts`), whose tasks are `review_due`, `new_words`
and `made_for_you` with no time estimate. This story adds a separate step list; it does not change that route.

### Acceptance criteria

- [ ] A type `{ steps: [{ kind, count, estimateMinutes }], totalEstimateMinutes }` lives in `packages/shared-types`.
- [ ] A GET route for the list is added to `ROUTE_PATTERNS` (path set here) and documented in this story.
- [ ] `estimateMinutes` comes from one fixed per-step constant (open question 4); the total is the sum rounded to 5.

### Rules

- Consumed by 54 and 55; the shape is a seam contract and changes only with those epics named in the epic file.
- Guest request returns the safe everyday default (guest screens are 52).

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run test:backend` | Pending: filled at story close        |

## Status

- Commits: —
- Not done / limitations: the estimate rule is a constant until owner question 4 is answered.
