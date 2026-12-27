---
purpose: "Story 50-3: Sheet and top menu"
status: active
last-verified: 2026-12-26
type: story
---

# Story 50-3: Sheet and top menu

**Status:** completed

## Requirement

**As a** learner, **I want** one Menu for the things that are not daily, **so that** the tabs stay about learning.

The menu holds Library, Assistant, Settings and account actions, as in `#menu` and `#menu-guest`.

### Acceptance criteria

- [x] A Menu button in the top bar opens a sheet on a phone and a panel on desktop.
- [x] Signed-in and guest contents match the two screens, without the feedback entry.
- [x] The sheet traps focus, closes on Escape and Close, and returns focus to the button.

### Rules

- The sheet is a shared component with a registry entry and stories.
- Signing out stays where it can be found from every tabbed page.

## Verification

| Command                                                                                                                                             | Result                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run format:check`, `npm run lint`, `npm run lint:css`                                                                                          | Pass; lint and CSS lint report 0 errors (warnings only)                                                                                                                                                                                    |
| `npm run build`                                                                                                                                     | Pass                                                                                                                                                                                                                                       |
| `npm test`, `npm run test:full`                                                                                                                     | Pass; full: 360, 303 and 1 test files, no failures                                                                                                                                                                                         |
| `npm run test-storybook --workspace=@mandarin/frontend`                                                                                             | Pass; 67 files, 294 tests                                                                                                                                                                                                                  |
| `check:registry-stories`, `check:module-boundaries`, `check:page-inventory`, `check:closure`, `check:env-template`                                  | Pass                                                                                                                                                                                                                                       |
| `design:lint`, `check:design-parity`, `check:spine-parity`, `check:class-catalog`, `check:doc-links`, `check:system-map`, `design-audit:foundation` | Pass                                                                                                                                                                                                                                       |
| `npm run design-audit`                                                                                                                              | Red, KF-006 (pre-existing): 277 errors, 406 warnings; 277 and 408 without this story                                                                                                                                                       |
| Chromium at 320, 360, 767, 768, 1280, 568x320 and 844x390 px, forced colours and reduced motion; guest and a stubbed signed-in session              | Bottom sheet below 768 px, side panel from 768; Menu, Close and items 48 px; Tab stays inside; Escape and navigation return focus to Menu; body scrolls with Close visible; no sideways page scroll; sign out from Settings lands on Today |

## Status

- Commits: one, `feat(epic-50): add the top menu on a shared sheet`.
- Landed: the shared `Sheet` on spine `Modal`, the Menu button that replaces `UserMenu` in the top bar, and an
  Account card on Settings holding the Profile link and Sign out.
- Screens without tabs show Close and no Menu, as their wireframes do. A guest who chooses Create account or Sign in
  lands on such a screen, so focus has no Menu button to return to there.
- Not done / limitations:
  - No Feedback entry (epic 57).
  - A signed-in learner's name is no longer in the top bar; it is on the Settings page.
  - The browser check used no backend; the signed-in session was stubbed at the network layer.
