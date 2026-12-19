---
purpose: "Story 37-4 — Frontend data layer: service, hooks, guest store, pending-log queue"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 37-4: Frontend data layer: service, hooks, guest store, pending-log queue

**Status:** planned

## Requirement

**As a** frontend engineer, **I want** one data layer for the guardrail, **so that** components never call the API and guests never write to the server.

No UI in this story.

### Acceptance criteria

- [ ] The service is the only `apiClient` caller; hooks wrap it. _Verify: module-boundary check._
- [ ] `guestSpeakingStore` uses `sessionStorage`; a guest log makes no request. _Verify: MSW test._
- [ ] `pendingLogQueue` uses `localStorage` and replays by `clientLogId` idempotently. _Verify: replay test._
- [ ] Status, log and target calls are covered by MSW tests. _Verify: `npm test`._

### Rules

- State stays out of `components/`; follow `frontend-api-client`.

## Verification

| Command        | Result  |
| -------------- | ------- |
| `npm test`     | pending |
| `npm run lint` | pending |

## Status

- Commits: 40
- Not done / limitations: none
