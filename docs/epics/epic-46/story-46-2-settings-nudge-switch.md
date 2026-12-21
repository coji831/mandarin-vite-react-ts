---
purpose: "Story 46-2 — Settings Practice nudges Switch (re-homed from Epic 44)"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-2: Settings "Practice nudges" Switch

**Status:** planned

## Requirement

**As a** registered learner, **I want** a "Practice nudges" switch in Settings, **so that** I can opt in or out of the practice nudge.

Re-homed from Epic 44 (AC4 settings control) on 2026-12-22; needs 46-1.

### Acceptance criteria

- [ ] `SettingsPage` shows an explicit `Switch` "Practice nudges", default off, reflecting `GET /v1/assistant/nudge-preference`. Verify: component test.
- [ ] Toggling sends `PUT` with `optedIn` and the browser timezone. Verify: component test with a stubbed timezone.
- [ ] Loading disables the Switch with "Saving..."; error reverts the toggle with an inline message; offline disables it with an Alert tone `warn` and sends nothing; a guest sees no control. Verify: component tests and story.

### Rules

- The component calls a hook, the hook a service; never `apiClient` directly.
- Quiet hours are text only: "Quiet hours 21:00 to 08:00, your time".

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
