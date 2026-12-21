---
purpose: "Story 46-5 - ExamAttempt store for registered users; guests keep scores session-local (epic 46 AC2)"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-5: Persisted scores for users, session-local for guests (BE)

**Status:** planned

## Requirement

**As a** registered learner, **I want** my completed mock scores saved, **so that** I can see my history across sessions.

Guests never reach this store (`business-model.md:64`: guest scores are session-local).

### Acceptance criteria

- [ ] Prisma model `ExamAttempt` (`userId` FK cascade, `level`, `part`, `score`, `total`, `completedAt`) with a migration. Verify: schema test.
- [ ] Submit for an authenticated user persists one row and returns the score; a guest submit returns the score and writes nothing. Verify: integration test for both.
- [ ] `GET` history route (auth, `{success, data}`, `ROUTE_PATTERNS`, OpenAPI contract test); guest gets 401. Verify: contract test.

### Rules

- No guest-keyed server store (BM L1).
- Error: a failed write returns the score with a retryable flag, not a 500 that loses the result.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
