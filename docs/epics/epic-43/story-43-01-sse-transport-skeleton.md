---
purpose: "Story 43-01 — SSE transport skeleton: POST turn route and GET SSE events route with Last-Event-ID replay"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-01: SSE transport skeleton

**Status:** completed

## Requirement

**As a** learner, **I want** my assistant turn to stream its tokens as they are produced, **so that** I see the answer start without waiting for the full reply.

Transport only: the model call and memory are separate stories (43-02, 43-05).

### Acceptance criteria

- [x] `POST /v1/assistant/turns` with `{sessionId, message}` returns `202 {turnId}`; verify with a route test.
- [x] `GET /v1/assistant/turns/:turnId/events` streams named events `token {turnId, text}`, `done {turnId, usage}`, `error {code, message}`; verify with an SSE test.
- [x] Events are written to the Redis list `assistant:turn:<turnId>:events` with TTL 300 s; a reconnect with `Last-Event-ID` replays from the buffer; verify with a replay test.
- [x] The new routes are added to `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js`.

### Rules

- Built on NestJS 11 `@Sse`. The error envelope is `{code, message}`, not `{success, data}`.
- One stream per turn.

## Verification

| Command                                                                                                      | Result                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format` (gate 1, touched files)                                                                     | Touched files formatted with prettier. `npm run format:check` exits 1 on three epic-43 planning docs (README, story-43-02, story-43-03) that predate this story. |
| `npm run lint` (gate 2)                                                                                      | 0 errors; warnings are pre-existing, none in the assistant or shared-constants files.                                                                            |
| `npm run lint:css --workspace=@mandarin/frontend` (gate 3)                                                   | Exit 0.                                                                                                                                                          |
| `npm run build` (gate 4)                                                                                     | Exit 0.                                                                                                                                                          |
| `npm test` (gate 5, changed scope)                                                                           | 3 files, 82 tests passed.                                                                                                                                        |
| `npm run test:full` (gate 6, route change)                                                                   | 256 files, 2012 tests passed after adding the optional-auth inventory row.                                                                                       |
| `npx vitest run apps/backend/src/modules/assistant`                                                          | 17 files, 231 tests passed after the expired-replay fix (a reconnect past cursor zero with an expired buffer now ends with `TURN_NOT_FOUND`).                    |
| `npm run typecheck --workspace=@mandarin/backend`                                                            | Exit 0 (after the replay fix and the `types/activity.ts` move).                                                                                                  |
| `npx vitest run src/modules/assistant/services/__tests__/AssistantTurnService.test.ts` (expired-replay test) | 17 tests passed; the new expired-buffer test fails on the pre-fix branch (an empty buffer ended the stream with no terminal event).                              |
| `npm run check:commit-message` (gate 21)                                                                     | Run after the commit lands; result reported with the commit.                                                                                                     |

## Status

- Landed: SSE transport skeleton. `POST /v1/assistant/turns` returns `202 {turnId}` and starts a deterministic fake turn. `GET /v1/assistant/turns/:turnId/events` streams named `token`/`done`/`error` events with `Last-Event-ID` replay from the Redis list `assistant:turn:<turnId>:events` (TTL 300 s, in-memory fallback). The routes are in `ROUTE_PATTERNS`.
- Not done / limitations: no quota (43-03), no memory (43-02), no tools (43-05), no frontend. Guests can start turns without a cap until 43-03. Turns are per-instance when Redis is absent. A turn with no event inside a 30 s start window is reported as `TURN_NOT_FOUND`, so a model that takes longer than that to produce its first token needs turn registration in a later story.
