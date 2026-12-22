---
purpose: "Story 46-5 - ExamAttempt store for registered users; guests keep scores session-local (epic 46 AC2)"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-5: Persisted scores for users, session-local for guests (BE)

**Status:** completed

## Requirement

**As a** registered learner, **I want** my completed mock scores saved, **so that** I can see my history across sessions.

Guests never reach this store (`business-model.md:64`: guest scores are session-local).

### Acceptance criteria

- [x] Prisma model `ExamAttempt` (`userId` FK cascade, `level`, `part`, `score`, `total`, `completedAt`) with a migration. Verify: schema test.
- [x] Submit for an authenticated user persists one row and returns the score; a guest submit returns the score and writes nothing. Verify: integration test for both.
- [x] `GET` history route (auth, `{success, data}`, `ROUTE_PATTERNS`, OpenAPI contract test); guest gets 401. Verify: contract test.

### Rules

- No guest-keyed server store (BM L1).
- Error: a failed write returns the score with a retryable flag, not a 500 that loses the result.

## Verification

| Command                                                                              | Result                                                        |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| `npx vitest run src/modules/exam-prep src/modules/assistant src/nest` (apps/backend) | 51 files, 560 tests passed                                    |
| `npm run test:full` (route set changed)                                              | backend 298 files passed; frontend 271, shared-utils 1 passed |
| `npm run format:check` (gate 1)                                                      | pass                                                          |
| `npm run lint` (gate 2)                                                              | 0 errors, 32 warnings (same 32 before the change)             |
| `npm run build` (gate 4)                                                             | pass                                                          |
| `npm test` (gate 5)                                                                  | all projects passed                                           |
| `npm run check:commit-message` (gate 21)                                             | run before commit, see below                                  |

## Status

- Completed: `ExamAttempt` model and additive migration `20261222120000_add_exam_attempt`; `POST /v1/exam-prep/mocks/submit` is `OptionalAuthGuard` (user persists one row, guest writes nothing, failed write returns the score with `persistence.retryable`); `GET /v1/exam-prep/attempts` (`RequireAuthGuard`, guest 401, `examPrepAttempts` in `ROUTE_PATTERNS`, OpenAPI).
- Not done / limitations: history is the latest 50 attempts, no pagination or per-level filter; no frontend consumer yet.
