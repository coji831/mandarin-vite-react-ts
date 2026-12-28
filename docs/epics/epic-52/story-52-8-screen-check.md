---
purpose: "Story 52-8: screen check"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-8: Screen check

**Status:** planned

## Requirement

**As a** builder, **I want** the screen check to cover epic 52, **so that** a missing frame fails.

### Acceptance criteria

- [ ] `EPIC` is 52 and all 21 ids; the two new Menu entries lose their `deferred` mark are listed; each compares its text.
- [ ] Its fake data uses the shared types' field names.

### Rules

- Every wireframe difference in the check names an epic, a spine issue or the owner's sign-off.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
