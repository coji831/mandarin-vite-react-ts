---
purpose: "Story 43-07 — Frontend sseClient: reconnect-safe, Last-Event-ID resume, named events"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-07: Frontend sseClient

**Status:** planned

## Requirement

**As a** learner, **I want** a dropped connection to resume the turn I was reading, **so that** a network blip does not lose the answer.

`sseClient` is not a spine component, so this story is not blocked by the spine change. It consumes the 43-01 routes and events.

### Acceptance criteria

- [ ] `sseClient.ts` subscribes to the named events `token`, `done` and `error`; verify with a unit test.
- [ ] On a dropped connection it reconnects with `Last-Event-ID` and does not duplicate tokens; verify with a test.
- [ ] Quota is not consumed twice on reconnect (the `turnId` is the key); verify with a test.

### Rules

- Lives in the feature or shared layer, not in a `components/` directory. Never calls `apiClient` from a component or hook.

## Verification

| Command                               | Result            |
| ------------------------------------- | ----------------- |
| `quality-gates` Tier 1 (rows 1-5, 21) | not run — planned |

## Status

- Commits: none yet.
- Not done / limitations: all. Depends on 43-01.
