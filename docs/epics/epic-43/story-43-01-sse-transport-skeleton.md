---
purpose: "Story 43-01 — SSE transport skeleton: POST turn route and GET SSE events route with Last-Event-ID replay"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-01: SSE transport skeleton

**Status:** planned

## Requirement

**As a** learner, **I want** my assistant turn to stream its tokens as they are produced, **so that** I see the answer start without waiting for the full reply.

Transport only: the model call and memory are separate stories (43-02, 43-05).

### Acceptance criteria

- [ ] `POST /v1/assistant/turns` with `{sessionId, message}` returns `202 {turnId}`; verify with a route test.
- [ ] `GET /v1/assistant/turns/:turnId/events` streams named events `token {turnId, text}`, `done {turnId, usage}`, `error {code, message}`; verify with an SSE test.
- [ ] Events are written to the Redis list `assistant:turn:<turnId>:events` with TTL 300 s; a reconnect with `Last-Event-ID` replays from the buffer; verify with a replay test.
- [ ] The new routes are added to `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js`.

### Rules

- Built on NestJS 11 `@Sse`. The error envelope is `{code, message}`, not `{success, data}`.
- One stream per turn.

## Verification

| Command                                    | Result                                   |
| ------------------------------------------ | ---------------------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)      | not run — planned                        |

## Status

- Commits: none yet.
- Not done / limitations: all. Depends on nothing in this epic.
