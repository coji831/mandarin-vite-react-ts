---
purpose: "Story 53-2: progress numbers"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-2: Progress numbers

**Status:** planned

## Requirement

**As a** learner, **I want** my counts by skill and week, **so that** I see movement.

### Acceptance criteria

- [ ] `GET /v1/progress/summary` returns the README shape for the signed-in learner only; 401 for a guest.
- [ ] The counts follow the README source table; `hear` and `say` are `null`.
- [ ] `tzOffsetMinutes` is minutes east of UTC; tests cover both sides of Monday 00:00 local, east and west.
- [ ] A missing or out-of-range `tzOffsetMinutes` (beyond -840..840) is 400.

### Rules

- A word tagged at several levels is counted once.
- `hasActivity` is false only when the learner has no study activity and every count is zero.
- The route is declared in `ROUTE_PATTERNS` and the OpenAPI file, typed in `packages/shared-types`.

## Verification

| Command | Result |
| ------- | ------ |

## Status

- Commits: —
