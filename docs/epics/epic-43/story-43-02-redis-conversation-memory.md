---
purpose: "Story 43-02 — Redis conversation memory under assistant:conv:<ownerKey>:<sessionId> with TTL to next UTC midnight plus 3600 s"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-02: Redis conversation memory

**Status:** completed

## Requirement

**As a** learner, **I want** the assistant to remember this session's earlier turns, **so that** follow-up questions make sense without storing a chat history forever.

The memory is short-lived by design; there is no `AssistantConversation` Prisma model in v1.

### Acceptance criteria

- [x] Session memory is stored at `assistant:conv:<ownerKey>:<sessionId>`, with `ownerKey` = `u:<userId>` or `g:<guestKey>`; verify with a repository test.
- [x] TTL equals seconds to the next UTC midnight plus 3600; verify with a unit test at a fixed clock.
- [x] A new session starts empty; verify with a test.

### Rules

- Uses the existing Redis client at `apps/backend/src/shared/infrastructure/redis/RedisClient.ts`.
- No Prisma model. No write to Postgres.

## Verification

| Command                                                                          | Result                                                                                                                              |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check` (gate 1)                                                  | Exit 0. The three epic-43 planning docs were formatted with prettier.                                                               |
| `npm run lint` (gate 2)                                                          | Exit 0, 0 errors; warnings are pre-existing.                                                                                        |
| `npm run lint:css --workspace=@mandarin/frontend` (gate 3)                       | Exit 0.                                                                                                                             |
| `npm run build` (gate 4)                                                         | Exit 0.                                                                                                                             |
| `npm run typecheck --workspace=@mandarin/backend`                                | Exit 0 (after narrowing the owner mapping to `typeof` checks).                                                                      |
| `npm test` (gate 5, changed scope)                                               | 18 files, 269 tests passed across the backend, frontend and shared-utils projects.                                                  |
| `npx vitest run apps/backend/src/modules/assistant apps/backend/src/nest/guards` | 14 files, 193 tests passed (key, TTL across UTC midnight, append and trim, read order, in-memory and Redis fallback, owner wiring). |
| `npm run check:commit-message` (gate 21)                                         | Run after the commit lands; result reported with the commit.                                                                        |

## Status

- Landed: conversation memory in Redis. `assistant:conv:<ownerKey>:<sessionId>` is a list trimmed to the last 20 messages, with TTL to the next UTC midnight plus 3600 s. The turn service reads the history into the model input and writes the exchange before `done`. The in-memory store is the fallback when Redis is absent or errors.
- Not done / limitations: no quota (43-03), no learner snapshot (43-04), no tools (43-05). A failed turn writes nothing to memory. Memory is per-instance when Redis is absent.
