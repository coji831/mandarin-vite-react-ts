---
purpose: "Story 43-02 — Redis conversation memory under assistant:conv:<ownerKey>:<sessionId> with TTL to next UTC midnight plus 3600 s"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-02: Redis conversation memory

**Status:** planned

## Requirement

**As a** learner, **I want** the assistant to remember this session's earlier turns, **so that** follow-up questions make sense without storing a chat history forever.

The memory is short-lived by design; there is no `AssistantConversation` Prisma model in v1.

### Acceptance criteria

- [ ] Session memory is stored at `assistant:conv:<ownerKey>:<sessionId>`, with `ownerKey` = `u:<userId>` or `g:<guestKey>`; verify with a repository test.
- [ ] TTL equals seconds to the next UTC midnight plus 3600; verify with a unit test at a fixed clock.
- [ ] A new session starts empty; verify with a test.

### Rules

- Uses the existing Redis client at `apps/backend/src/shared/infrastructure/redis/RedisClient.ts`.
- No Prisma model. No write to Postgres.

## Verification

| Command                                    | Result                                   |
| ------------------------------------------ | ---------------------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)      | not run — planned                        |

## Status

- Commits: none yet.
- Not done / limitations: all. Depends on 43-01 for the session wiring.
