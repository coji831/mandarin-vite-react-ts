---
purpose: "Story 37-5 — Dashboard gauge, banner and nudge, guest parity"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 37-5: Dashboard gauge, banner and nudge, guest parity

**Status:** planned

## Requirement

**As a** learner, **I want** to see my weekly minutes and be nudged to speak, **so that** I close the gap before the exam.

Archetype `overview`; the design note in the README applies.

### Acceptance criteria

- [ ] A `Progress` bar shows "N / 120 min" as text. _Verify: component test._
- [ ] The two-week banner (`Alert`, no dismiss) has the primary CTA "Start 15-Min Guided Prompt Now" and tutor links secondary. _Verify: test._
- [ ] The below-pace nudge is an info `Alert` with `role="status"`; nothing gates a route. _Verify: test._
- [ ] Guests see the gauge from the session store. _Verify: guest test._
- [ ] Loading, empty and error states render. _Verify: tests._

### Rules

- Tokens only; forced-colors block for the gauge fill; targets at least 28 px, primary 44 px.
- No page-scoped layout CSS.

## Verification

| Command                                           | Result  |
| ------------------------------------------------- | ------- |
| `npm run lint:css --workspace=@mandarin/frontend` | pending |
| `npm test`                                        | pending |

## Status

- Commits: 50
- Not done / limitations: none
