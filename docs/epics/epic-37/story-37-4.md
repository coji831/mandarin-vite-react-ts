---
purpose: "Story 37-4 — Frontend data layer: service, hooks, guest store, pending-log queue"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 37-4: Frontend data layer: service, hooks, guest store, pending-log queue

**Status:** completed

## Requirement

**As a** frontend engineer, **I want** one data layer for the guardrail, **so that** components never call the API and guests never write to the server.

No UI in this story.

### Acceptance criteria

- [x] The service is the only `apiClient` caller; hooks wrap it. _Verify: module-boundary check._
- [x] `guestSpeakingStore` uses `sessionStorage`; a guest log makes no request. _Verify: MSW test._
- [x] `pendingLogQueue` uses `localStorage` and replays by `clientLogId` idempotently. _Verify: replay test._
- [x] Status, log and target calls are covered by MSW tests. _Verify: `npm test`._

### Rules

- State stays out of `components/`; follow `frontend-api-client`.

## Verification

| Command                           | Result          |
| --------------------------------- | --------------- |
| `npm run format:check`            | pass            |
| `npm run lint`                    | pass (0 errors) |
| `npm run build`                   | pass            |
| `npm test`                        | pass            |
| `npm run check:module-boundaries` | pass            |
| `npm run check:commit-message`    | pass            |

## Status

- Commits: 721dca45, ae89ecb4
- Not done / limitations: none

**Fixed after review:** the offline queue is per user (`speakingGuardrail.pendingLogs.<userId>`, id from `useAuth` via `SpeakingPromptPage`), so one account's entries never flush under another's session. A replay rejected with a non-retryable 4xx (not 408/429) leaves the queue; network, 5xx, 408 and 429 stay. A first-attempt 400/422 is shown as `failed` and not queued.
