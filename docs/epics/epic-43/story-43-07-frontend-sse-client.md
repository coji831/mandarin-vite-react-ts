---
purpose: "Story 43-07 — Frontend sseClient: reconnect-safe, Last-Event-ID resume, named events"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-07: Frontend sseClient

**Status:** completed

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

| Command                                                    | Result                                                                                                                                                                                        |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format` (gate 1, touched files)                   | Touched files formatted with prettier; `npm run format:check` exit 0.                                                                                                                         |
| `npm run lint` (gate 2)                                    | Exit 0, 0 errors; 30 pre-existing warnings, none blocking.                                                                                                                                    |
| `npm run lint:css --workspace=@mandarin/frontend` (gate 3) | Exit 0, 0 errors (6 pre-existing warnings).                                                                                                                                                   |
| `npm run build` (gate 4)                                   | Exit 0 (`tsc -b` and `vite build` for the frontend clean).                                                                                                                                    |
| `npm test` (gate 5, changed scope)                         | 3 files, 82 tests passed.                                                                                                                                                                     |
| `npx vitest run src/features/assistant` (in apps/frontend) | 2 files, 9 tests passed (token order, done and error terminals, Last-Event-ID reconnect without duplicates, no re-POST, give-up after N retries, refused stream, abort, POST returns turnId). |
| `npm run check:commit-message` (gate 21)                   | Run after the commit lands; result reported with the commit.                                                                                                                                  |

## Status

- Landed: `features/assistant/services/sseClient.ts` (fetch-based reader for `GET /v1/assistant/turns/:turnId/events`, named `token`/`done`/`error` events, `Last-Event-ID` reconnect with bounded retry and an `offline` state, never re-POSTs) and `assistantTurnService.ts` (`POST /v1/assistant/turns` through `apiClient`). Tests use injected fetch and wait.
- Not done / limitations: no UI (43-08). The client uses fetch rather than EventSource because EventSource cannot send a `Last-Event-ID` header on a client-started reconnect. Depends on 43-01 (landed).
