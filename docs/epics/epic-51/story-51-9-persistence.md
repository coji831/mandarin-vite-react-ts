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

Depends on 51-2. Owner answer 1 (open question 1) is pending; the architect default is one session row per user, created here.

### Acceptance criteria

- [ ] `today-resume` offers "Resume" as a primary `Button` when a run exists.
- [ ] `session-savefail` shows when a save fails and keeps the answer on screen.
- [ ] `session-expired` shows when a run's session row is past its limit.

### Rules

- A new table or column is added to the Prisma schema with a migration in the same change.

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run test:backend` | Pending: filled at story close        |

## Status

- Commits: —
- Not done / limitations: depends on owner answer 1.
