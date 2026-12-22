---
purpose: "Story 47-5: switch adoption counted from PathTransitionEvent fixture rows; fixture-only until Epic 41 ships a writer."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-5: Switch adoption from PathTransitionEvent

**Status:** planned

## Requirement

**As an** admin, **I want** completed switches counted from `PathTransitionEvent` rows, **so that** the bridge's value is measured.

Blocked on an open question: no committed writer of `PathTransitionEvent` was found. The story is fixture-only until Epic 41 ships one.

### Acceptance criteria

- [ ] Switch adoption computed from fixture `PathTransitionEvent` rows.
- [ ] Test shows the computation over a fixture set with completed and incomplete switches.

### Rules

- Do not invent a writer. The model is `PathTransitionEvent` in `apps/backend/prisma/schema.prisma`.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: live data waits on Epic 41's writer (open question).
