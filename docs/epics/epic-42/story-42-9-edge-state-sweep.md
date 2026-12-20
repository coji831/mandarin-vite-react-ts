---
purpose: "Story 42-9 — edge-state sweep for Explain: guest, empty, error, loading, offline, quota-exhausted"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-9: Edge-state sweep

**Status:** planned

## Requirement

**As a** learner on any connection or account state, **I want** every Explain edge state to show a clear message, **so that** the slot never looks broken.

This story checks the edge states named in the README (guest, empty, error, loading, offline) and quota exhaustion for guests.

### Acceptance criteria

- [ ] Guest, empty, error, loading, offline and quota-exhausted each have a test that asserts the rendered state and the absence of a vendor call on error (AC5).
- [ ] Guest quota-exhausted shows `GuestUpsell`, and the report affordance stays disabled offline.
- [ ] The sweep is recorded in the 42-8 verification artifact.

### Rules

- No new state is invented; states match the design note list.

## Verification

| Command        | Result                                 |
| -------------- | -------------------------------------- |
| `npm run test` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
