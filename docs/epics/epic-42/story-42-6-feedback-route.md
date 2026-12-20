---
purpose: "Story 42-6 — POST /v1/assistant/explain and POST /v1/assistant/feedback: ROUTE_PATTERNS entries, Nest module wiring, authenticated feedback validation, stores AssistantFeedback"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 42-6: POST /v1/assistant/feedback

**Status:** completed

## Requirement

**As a** signed-in learner, **I want** to report a mistake in an explanation, **so that** the content owner can review it.

The affordance is authenticated only; guests see a disabled control with a sign-in prompt (D4).

### Acceptance criteria

- [x] `POST /v1/assistant/feedback` is added to `ROUTE_PATTERNS` and accepts `FeedbackRequest` (AC3). `POST /v1/assistant/explain` is added alongside it (D3, `assistantExplain`).
- [x] An authenticated request with a valid `explainId` stores one `AssistantFeedback` row and returns success (AC3).
- [x] An unauthenticated request is rejected; an invalid body (missing `explainId`, oversized `note`) is rejected by validation.

### Rules

- `FeedbackRequest` is `{ explainId, note? }` in `packages/shared-types`.
- No guest writes.

## Verification

| Command                                                                                                   | Result                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run typecheck --workspace=@mandarin/backend`                                                         | pass, no errors                                                                                                                                                                                                                |
| `npx vitest run src/modules/assistant src/nest/__tests__/rate-limit-assistant-feedback.test.ts` (backend) | pass, controller, service and repository tests for feedback, and the 10-per-minute limiter                                                                                                                                     |
| `npx eslint src/modules/assistant src/nest/app.module.ts` (backend)                                       | pass, 0 problems                                                                                                                                                                                                               |
| `npm run lint`                                                                                            | pass, 0 errors; 30 pre-existing warnings, none in the touched files                                                                                                                                                            |
| `npm run format:check`                                                                                    | pass, all matched files use Prettier code style                                                                                                                                                                                |
| `npm run build`                                                                                           | pass                                                                                                                                                                                                                           |
| `npm run test:full`                                                                                       | backend and shared suites pass (242 files, 2534 tests). One frontend file, `WordPopover.test.tsx`, failed once under full-suite load (1 of 26 tests); it passes 26 of 26 when rerun alone. Frontend is untouched by this story |
| `npm run check:commit-message`                                                                            | run after the commit lands (gate 21 reads history)                                                                                                                                                                             |

## Status

- Commits: explain and feedback routes on the assistant module; `ROUTE_PATTERNS` entries for both routes; `FeedbackRequest` and `FeedbackResponse` in `packages/shared-types`; `AssistantModule` wired in the app module; the explain route added to the optional-auth coverage inventory.
- Not done / limitations:
  - Quota is charged on success only (D8, closed in the epic 42 fix commit). A failed generation consumes nothing.
  - A quota refusal answers `status: "quota_exhausted"` with HTTP 200, not 429. `ExplainStatus` now includes `quota_exhausted`.
  - `POST /v1/assistant/feedback` has a per-IP limiter of 10 requests per minute (`ASSISTANT_FEEDBACK_LIMITER_CONFIG`, mounted path-scoped in `configure-app.ts`). It keys by IP because the limiter runs before the Nest guards attach `req.userId`, the same as the quiz feedback limiter. The 429 body is `{ error, code: "RATE_LIMIT" }`.
  - Generation failure (gateway error or empty body) answers 503 `SERVICE_UNAVAILABLE` with "Failed to generate explanation". Story 42-5 said "server error"; 503 was chosen because the failure is a dependency failure.
  - The feedback `note` limit is 500 characters after trimming. The story gave no number, so 500 was chosen here. `explainId` is capped at 64 characters. An unknown body field is rejected.
  - `explainId` is not checked against `ExplainCache`: curated explains have no cache row (story 42-4 decision), so the boundary validates shape only.
  - The explain route accepts `kind` as `word` or `grammar` only, matching the subject source. The explain route returns 200 and the feedback route returns 201.
