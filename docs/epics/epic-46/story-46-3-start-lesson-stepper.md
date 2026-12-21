---
purpose: "Story 46-3 — Made-for-You Start lesson in-page stepper (re-homed from Epic 44)"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-3: Made-for-You "Start lesson" in-page stepper

**Status:** completed

## Requirement

**As a** learner with a built Made-for-You lesson, **I want** "Start lesson" to walk me through the items, **so that** the button leads somewhere instead of only moving focus.

Re-homed from Epic 44 (Start lesson deferral) on 2026-12-22. Fallback if the owner declines: relabel the button.

### Acceptance criteria

- [x] "Start lesson" opens a stepper inside `MadeForYouPanel` at `/learn/made-for-you` with Back, Next and Done. Verify: component test.
- [x] State is session-local: no new route, no new event (clause 7). Verify: test asserts no navigation and no event call.
- [x] Back is disabled on the first step; Done is the single primary Button on the last step; focus moves to the step heading. Verify: component test and story.
- [x] A lesson with no items shows no stepper. Verify: component test.

### Rules

- Works offline (no request); guest behaviour follows the panel's existing guest state.

## Verification

| Command                                                                                | Result                                                                                                                                                           |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/features/made-for-you src/features/assistant src/pages` (frontend) | 38 files, 262 tests passed                                                                                                                                       |
| `npm test` (Tier 1)                                                                    | 1 file, 16 tests passed (changed scope); with format:check, lint (0 errors), lint:css (0 errors), build, design-audit:foundation, check:page-inventory all green |

## Status

- Landed: `useLessonStepper` hook and the stepper inside `MadeForYouPanel` (Back, Next, Done; focus to the step heading), unit and component tests, a single-item story.
- Not done / limitations: none. Offline hides the stepper with the panel's existing warn Alert, since no lesson is shown offline.
