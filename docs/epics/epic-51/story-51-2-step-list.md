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
- [ ] `estimateMinutes` comes from one fixed per-step constant (decided, question 3); the total is the plain sum, not rounded to 5 (the wireframe shows 12).

### Screens

This story owns no screen. It records the step list the Today and run screens read.

| Screen                                                       | Frame                       | Controls (variant · text → target) | States                                                                                                                                                                   | Value sources                                                                                                                        |
| ------------------------------------------------------------ | --------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `today-everyday`, `today-hsk`, `today-back`, `today-offline` | plan card                   | none (the card reads the list)     | the card has no own state; screen states are in 51-5                                                                                                                     | "About 12 minutes" and "Review 14 words · …": `totalEstimateMinutes`, `steps[].count`, the fixed per-step rule (decided, question 3) |
| `session-front` (`Step 1 of 4`)                              | progress bar and step label | none                               | Progress set: default, hover, focus, pressed, disabled, loading, empty, error, success; in use: default; the rest not applicable (a read-only bar has no control states) | `steps` length (4) and the current step index                                                                                        |

### Rules

- Consumed by 54 and 55; the shape is a seam contract and changes only with those epics named in the epic file.
- Guest request returns the safe everyday default (guest screens are 52).

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: the rule is decided (question 3: fixed minutes per step, summed); the per-step minute values are not recorded in this pack yet.
