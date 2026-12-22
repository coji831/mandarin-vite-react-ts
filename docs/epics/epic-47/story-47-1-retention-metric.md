---
purpose: "Story 47-1: week-2 registered retention definition and pure functions, with zero-denominator handling and pinned-time unit tests."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-1: Metric definitions and pure functions

**Status:** planned

## Requirement

**As an** admin, **I want** week-2 registered retention computed from `account_registered` and activity events, **so that** the north star is measured by code, not estimated.

Week 2 is days 8 to 14 after `account_registered`. Active in week 2 means any `ActivityEvent` on those days. Decision D5 is cited only as the decision id.

### Acceptance criteria

- [ ] Pure function computes the share of registered learners active on days 8 to 14 (unit test with pinned time).
- [ ] Zero denominator returns value 0 with `insufficient: true` (unit test).
- [ ] Definition text is the same one recorded in the verification artifact (47-11).

### Rules

- No guest rows; no PII; no writes.
- Baseline: the 10% cohort's week-1 retention is recorded, no launch gate.

## Verification

| Command                    | Result                              |
| -------------------------- | ----------------------------------- |
| `npm run test:changed:backend` | not run (planned)               |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
