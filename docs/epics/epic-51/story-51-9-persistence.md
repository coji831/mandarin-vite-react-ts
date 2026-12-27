---
purpose: "Story 51-9: resume, save-failure and expired states for the daily session"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-9: Persistence

**Status:** planned

## Requirement

**As a** learner, **I want** a run I left to resume, and a failed save not to lose my answers, **so that** I can finish later.

Depends on 51-2. Open question 1 is pending; the default is one session row per user, created here.

### Acceptance criteria

- [ ] `today-resume`: "Your session is saved", the steps left, "Continue session" (primary), "Read something".
- [ ] `session-savefail`: "That rating was not saved. It is kept here." with a primary "Try again"; the rating goes to
      `ratingOutbox`.
- [ ] `session-expired` shows when the sign-in has ended (not when a run is old): "Sign in and continue" returns to the
      same step with the kept answers.

### Rules

- A new table or column is added to the Prisma schema with a migration in the same change.

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: depends on owner answer 1.
