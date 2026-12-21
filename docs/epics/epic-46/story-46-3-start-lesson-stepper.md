---
purpose: "Story 46-3 — Made-for-You Start lesson in-page stepper (re-homed from Epic 44)"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-3: Made-for-You "Start lesson" in-page stepper

**Status:** planned

## Requirement

**As a** learner with a built Made-for-You lesson, **I want** "Start lesson" to walk me through the items, **so that** the button leads somewhere instead of only moving focus.

Re-homed from Epic 44 (Start lesson deferral) on 2026-12-22. Fallback if the owner declines: relabel the button.

### Acceptance criteria

- [ ] "Start lesson" opens a stepper inside `MadeForYouPanel` at `/learn/made-for-you` with Back, Next and Done. Verify: component test.
- [ ] State is session-local: no new route, no new event (clause 7). Verify: test asserts no navigation and no event call.
- [ ] Back is disabled on the first step; Done is the single primary Button on the last step; focus moves to the step heading. Verify: component test and story.
- [ ] A lesson with no items shows no stepper. Verify: component test.

### Rules

- Works offline (no request); guest behaviour follows the panel's existing guest state.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
