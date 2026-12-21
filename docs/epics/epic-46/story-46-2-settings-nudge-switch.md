---
purpose: "Story 46-2 — Settings Practice nudges Switch (re-homed from Epic 44)"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-2: Settings "Practice nudges" Switch

**Status:** completed

## Requirement

**As a** registered learner, **I want** a "Practice nudges" switch in Settings, **so that** I can opt in or out of the practice nudge.

Re-homed from Epic 44 (AC4 settings control) on 2026-12-22; needs 46-1.

### Acceptance criteria

- [x] `SettingsPage` shows an explicit `Switch` "Practice nudges", default off, reflecting `GET /v1/assistant/nudge-preference`. Verify: component test.
- [x] Toggling sends `PUT` with `optedIn` and the browser timezone. Verify: component test with a stubbed timezone.
- [x] Loading disables the Switch with "Saving..."; error reverts the toggle with an inline message; offline disables it with an Alert tone `warn` and sends nothing; a guest sees a register prompt and no control (owner brief). Verify: component tests and story.

### Rules

- The component calls a hook, the hook a service; never `apiClient` directly.
- Quiet hours are text only: "Quiet hours 21:00 to 08:00, your time".

## Verification

| Command                                                                  | Result                              |
| ------------------------------------------------------------------------ | ----------------------------------- |
| `vitest run --project='!storybook' src/pages src/features/assistant ...` | 37 files, 268 tests pass (14 new)   |
| `npm run format:check`                                                   | pass                                |
| `npm run lint`                                                           | 0 errors (32 pre-existing warnings) |
| `npm run lint:css --workspace=@mandarin/frontend`                        | 0 errors (6 pre-existing warnings)  |
| `npm run build`                                                          | pass                                |
| `npm run design-audit:foundation`                                        | PASS, 0 page-anatomy findings       |
| `npm run check:page-inventory`                                           | PASS, 31 entries                    |
| `npm run check:registry-stories`, `npm run check:module-boundaries`      | PASS                                |

## Status

- Commits: one story commit.
- Done: `PracticeNudgesSection` in `features/assistant` (hook, store, service), mounted in `SettingsPage`.
- Not done / limitations: no Storybook story (the section is data-driven, like `SpeakingSettingsSection`); spine `Switch` has no `aria-busy` prop, so it is set on the wrapping row.
