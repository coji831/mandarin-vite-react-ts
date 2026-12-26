---
purpose: "Story 50-5: Screen check and review stops"
status: active
last-verified: 2026-12-26
type: story
---

# Story 50-5: Screen check and review stops

**Status:** completed

## Requirement

**As a** owner, **I want** the built app compared with the wireframe, and builds that stop for review, **so that** epics do not drift from the design.

The screens and the map of which epic owns them are in `docs/planning/epics-50-58.md`.

### Acceptance criteria

- [x] `screens.e2e.mjs` takes a list of screen id, address and state, and checks tabs shown or hidden, tab order, the Menu entries, main button wording, no sideways scroll at 320 and 360 px, and 44 px targets.
- [x] It writes a screenshot of each screen beside the wireframe screen for review.
- [x] It fails when a listed screen id is not in `wireframes.html`.
- [x] `epic-plan` stops for the owner's plan review and `epic-close` stops for the owner's audit before the PR merges, for epics 50 onward.

### Rules

- The wireframe is replaced whole, never edited by hand here.
- A check that cannot fail does not count.

## Verification

| Command                                                                                                                    | Result                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `npm run e2e`                                                                                                              | Pass, all four scripts; screen check: 8 screens at 320, 360 and 1280 px, and the last item above the bar at 320 and 360 px |
| Screen check, mutated: unknown id in the list                                                                              | Fails: `screen id not in wireframes.html: "no-such-screen"`                                                                |
| Mutated: rail and bar removed; tabs placed inside the menu sheet; a tab label changed                                      | Fails on tabs shown, hidden and order, and on the current tab; with no bar the last-item check fails too                   |
| Mutated: wrong tab marked current; Menu shown only on Today                                                                | Fails on current tab and Menu button, and reports both recorded `notfound` differences as stale                            |
| Mutated: Read marked current on an unknown address                                                                         | Fails at all three widths: `currentTab: built "Read", recorded difference null`                                            |
| Mutated: a Menu entry renamed, Feedback added, the signed-in note and the not-found button reworded                        | Fails on Menu entries, Menu notes and main button                                                                          |
| Mutated: 900 px block on a page; Menu button 30 px tall; card title no longer stretched over its card                      | Fails on sideways scroll at 320 and 360 px, and on 44 px targets                                                           |
| Mutated: bottom bar `position: fixed`                                                                                      | Fails: the last item on `/settings` is covered at 320 and 360 px                                                           |
| `npm run format:check`, `npm run lint`, `npm run lint:css`, `npm run build`                                                | Pass; lint and CSS lint report 0 errors (warnings only)                                                                    |
| `npm test`, `npm run test:full`                                                                                            | Pass; full: 360, 305 and 1 test files, no failures                                                                         |
| `check:env-template`, `check:load`, `check:solar-parity`, `check:doc-links`, `check:system-map`, `design-audit:foundation` | Pass                                                                                                                       |
| `npm run design-audit`                                                                                                     | Red, KF-006 (pre-existing): 277 errors, 406 warnings, the same with and without this story                                 |

Each mutation was reverted after its run.

## Status

- Commits: one, `feat(epic-50): check built screens against the wireframe`.
- Landed: `apps/frontend/e2e/screens.e2e.mjs` in `npm run e2e`, the two review stops in the `epic-plan` and
  `epic-close` skills, and a 48 px "Practise the four tones" button on the guest Today page (it was 36 px).
  The `epic-close` exit gate was reworded with its requirements kept, and two repeated phrases elsewhere in the
  skill were cut to stay inside its size budget.
- Screenshots, wireframe on the left: `verification-artifacts/screens/<id>-<320|360|desktop>.png` (not committed).
- A new screen is one line in `SCREENS`; an epic that rebuilds a tab removes its `rebuiltIn` field, which turns
  the main button check on.
- Recorded differences from the wireframe, for the owner's audit (the check holds the built value of the first
  two, so any other value fails):
  - `notfound`: the top bar keeps Menu, and no tab is marked current (the wireframe marks Today).
  - `notfound`: a description sits under the heading, and the button label is underlined.
  - `menu`, `menu-guest`: no Feedback entry (epic 57); Close is an icon named "Close", not the word.
- Not done / limitations:
  - The tab screens show today's pages, so only the shell is compared; their main button wording is not checked.
  - No backend: guest pages show their no-data states, and the signed-in session is stubbed.
  - With no backend, the Speak error state has no `h1`; not changed here.
