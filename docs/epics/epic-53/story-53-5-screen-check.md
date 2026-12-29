---
purpose: "Story 53-5: screen check"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-5: Screen check

**Status:** planned

## Requirement

**As the** owner, **I want** the screen check to cover these screens, **so that** drift is caught before the audit.

### Acceptance criteria

- [ ] `EPIC` is 53; `progress` loses `rebuiltIn`; every frame in stories 53-3 and 53-4 is added.
- [ ] `npm run e2e:screens` passes, and each screenshot is laid over its frame.
- [ ] `today-back` still passes with the renamed field.

### Rules

- Run it before the handoff; a check that was never run is not done.
- The screen check is untyped `.mjs`: the response shapes are checked by the backend and frontend tests, and the walk on a real backend confirms the page reads them.
- `today-back` checks that "See everything waiting" opens the due-word review.

## Verification

| Command | Result |
| ------- | ------ |

## Status

- Commits: —
