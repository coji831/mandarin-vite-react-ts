---
purpose: "Story 47-3: read-only repository methods over ActivityEvent and PathTransitionEvent that exclude guest rows, with integration tests on fixtures."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-3: Read adapters over ActivityEvent and PathTransitionEvent

**Status:** planned

## Requirement

**As a** metrics module, **I want** read-only repository methods over the activity log, **so that** every KPI reads one substrate and guest rows never enter a number.

`ActivityEvent` and `PathTransitionEvent` are Prisma models; the adapters only read.

### Acceptance criteria

- [ ] Read-only repository methods over `ActivityEvent` and `PathTransitionEvent` exist; no write method is added.
- [ ] Guest rows are excluded from every read (AC3, T12).
- [ ] Integration tests on fixtures cover each method.

### Rules

- No new event type, no new write route (clause 7).

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
