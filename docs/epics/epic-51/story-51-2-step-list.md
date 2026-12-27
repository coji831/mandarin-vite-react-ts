---
purpose: "Story 51-2: daily step list seam and GET route with the time-estimate rule"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-2: Daily step list and route

**Status:** completed

## Requirement

**As a** learner, **I want** one list of what is due today with an estimate, **so that** Start knows what to run.

The nearest existing source is `GET /v1/assistant/daily-plan` (`ROUTE_PATTERNS.assistantDailyPlan`, served by
`apps/backend/src/modules/assistant/nest/assistant-nest.controller.ts`), whose tasks are `review_due`, `new_words`
and `made_for_you` with no time estimate. This story adds a separate step list; it does not change that route.

### Acceptance criteria

- [x] A type `{ steps: [{ kind, count, estimateMinutes }], totalEstimateMinutes }` lives in `packages/shared-types`
      (`DailyStepList`, `DailyStep`, `DailyStepKind`, `DailyStepListEnvelope` in `assistant-content.ts`).
- [x] A GET route for the list is added to `ROUTE_PATTERNS` (path set here) and documented in this story.
- [x] `estimateMinutes` comes from one fixed per-step constant (decided, question 3); the total is the plain sum, not rounded to 5 (the wireframe shows 12).

### Screens

This story owns no screen. It records the step list the Today and run screens read.

| Screen                                                       | Frame                       | Controls (variant · text → target) | States                                                                                                                                                                   | Value sources                                                                                                                        |
| ------------------------------------------------------------ | --------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `today-everyday`, `today-hsk`, `today-back`, `today-offline` | plan card                   | none (the card reads the list)     | the card has no own state; screen states are in 51-5                                                                                                                     | "About 12 minutes" and "Review 14 words · …": `totalEstimateMinutes`, `steps[].count`, the fixed per-step rule (decided, question 3) |
| `session-front` (`Step 1 of 4`)                              | progress bar and step label | none                               | Progress set: default, hover, focus, pressed, disabled, loading, empty, error, success; in use: default; the rest not applicable (a read-only bar has no control states) | `steps` length (4) and the current step index                                                                                        |

### Rules

- Consumed by 54 and 55; the shape is a seam contract and changes only with those epics named in the epic file.
- Guest request returns the safe everyday default (guest screens are 52).

### Route and rule

- Route: `GET /v1/assistant/daily-steps` (`ROUTE_PATTERNS.assistantDailyStepList`), `OptionalAuthGuard`, served by
  `AssistantNestController.dailyStepList`, body `{ success: true, data: DailyStepList }`, 500 `LOAD_ERROR`.
- Service: `DailyStepListService` (`services/DailyStepListService.ts`) reads the same counts as the daily plan and runs
  them through the shared `scheduleDailyPlanTasks` rule. The step mapping is the pure `buildDailyStepList`
  (`types/daily-step-list.ts`).
- Per-step minutes, one named constant `DAILY_STEP_ESTIMATE_MINUTES`: `review_due` 8, `new_words` 4. A step is listed
  only when its count is above zero; `made_for_you` is not a step.
- Guest: the empty list `{ steps: [], totalEstimateMinutes: 0 }`, with no read.

## Verification

| Command                                                       | Result                                                                                                            |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npx prettier --write <touched files>`                        | done; `npm run format:check` passes                                                                               |
| `npm run lint`                                                | 0 errors, 33 warnings (none in the touched files' new code)                                                       |
| `npm run lint:css --workspace=@mandarin/frontend`             | 0 errors, 6 warnings (not in touched files)                                                                       |
| `npm run typecheck --workspace=@mandarin/backend`             | passes                                                                                                            |
| `npm run build`                                               | passes                                                                                                            |
| `NODE_OPTIONS=--no-experimental-webstorage npm run test:full` | passes: 367/367 backend files (3727 tests), 308/308 frontend files (2491 tests), 1/1 shared-utils file (16 tests) |

The route adds one path, so the openapi header count moved from 86 to 87 route paths, and the three tests that assert
it were updated with it.

## Status

- Commits: recorded by `npm run epic:close`
- Landed: the step list type in `packages/shared-types`, the `GET /v1/assistant/daily-steps` route with its openapi entry
  and optional-auth inventory row, the rule and service, and their tests.
- Not done / limitations: the per-step minutes (8 and 4) are the values chosen for this story, since the pack did not
  record them; they are not yet checked against the wireframe copy. The guest default is the empty list, which is the
  reading of "safe everyday default" used here.
- Stub (kinds): the step list returns only `review_due` and `new_words`; no Read or Write kind exists. Replaced by epic 54
  (reader step) and epic 55 (HSK writing step). Pinned by `apps/backend/src/modules/assistant/__tests__/assistant-daily-steps-openapi.test.ts`
  ("closes the step kinds to review_due and new_words").
- Confirmed by the owner: per-step minutes 8 (`review_due`) and 4 (`new_words`) are kept; no replacing epic.
