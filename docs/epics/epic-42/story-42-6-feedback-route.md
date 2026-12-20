---
purpose: "Story 42-6 — POST /v1/assistant/feedback: ROUTE_PATTERNS entry, authenticated validation, stores AssistantFeedback"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-6: POST /v1/assistant/feedback

**Status:** planned

## Requirement

**As a** signed-in learner, **I want** to report a mistake in an explanation, **so that** the content owner can review it.

The affordance is authenticated only; guests see a disabled control with a sign-in prompt (D4).

### Acceptance criteria

- [ ] `POST /v1/assistant/feedback` is added to `ROUTE_PATTERNS` and accepts `FeedbackRequest` (AC3).
- [ ] An authenticated request with a valid `explainId` stores one `AssistantFeedback` row and returns success (AC3).
- [ ] An unauthenticated request is rejected; an invalid body (missing `explainId`, oversized `note`) is rejected by validation.

### Rules

- `FeedbackRequest` is `{ explainId, note? }` in `packages/shared-types`.
- No guest writes.

## Verification

| Command        | Result                                 |
| -------------- | -------------------------------------- |
| `npm run test` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
