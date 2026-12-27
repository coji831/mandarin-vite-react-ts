---
purpose: "Story 50-2: Five tabs"
status: active
last-verified: 2026-12-26
type: story
---

# Story 50-2: Five tabs

**Status:** completed

## Requirement

**As a** learner, **I want** five tabs that are always in the same place, **so that** I can reach today's work, reading, speaking, HSK and progress in one tap.

Both feature sets are open to everyone; no tab is locked or hidden by level.

### Acceptance criteria

- [x] Desktop shows a left rail and phone widths a bottom bar, with Today, Read, Speak, HSK, Progress.
- [x] The current tab is marked, including on its sub-pages, and announced as the current page.
- [x] Tabs are hidden on the screens listed in the design note and shown everywhere else.
- [x] At 320 px nothing scrolls sideways and the bar covers no content or focused control.

### Rules

- No lock, redirect or disabled state from learning phase.
- One list of tabs feeds both bars.

## Verification

| Command                                                                                                                       | Result                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check`, `npm run lint`, `npm run lint:css`                                                                    | Pass; lint and CSS lint report 0 errors (warnings only)                                                                                                                |
| `npm run build`                                                                                                               | Pass                                                                                                                                                                   |
| `npm test`, `npm run test:full`                                                                                               | Pass; full: 360, 302 and 1 test files, no failures                                                                                                                     |
| `npm run test-storybook`                                                                                                      | Pass; 66 files, 290 tests                                                                                                                                              |
| `check:registry-stories`, `check:module-boundaries`, `check:page-inventory`, `check:closure`, `check:env-template`            | Pass                                                                                                                                                                   |
| `design:lint`, `check:design-parity`, `check:class-catalog`, `check:doc-links`, `check:system-map`, `design-audit:foundation` | Pass                                                                                                                                                                   |
| `npm run design-audit`                                                                                                        | Red, KF-006 (pre-existing): 277 errors, 408 warnings; none added in the files of this story                                                                            |
| Chromium at 320, 360, 767, 768 and 1280 px, guest, no backend                                                                 | Bar below 768 px and rail above; one current tab per owned path; no tabs and a Close link on each hidden screen; no sideways page scroll; bar does not overlap content |

## Status

- Commits: one, `feat(epic-50): add the five tabs as a rail and a bottom bar`.
- Landed: the tab list in `shared/constants/tabs.ts`, the five-item rail, the `BottomNav` bar, a Close link in the
  top bar on screens without tabs, and "Go to Today" on the not-found page.
- Not done / limitations:
  - Until stories 50-3 and 50-4 add their links, no link leads to `/library`, its radicals, grammar, sounds and
    idioms pages, or the quiz picker `/test/quiz`.
  - An unknown address under a tab prefix (for example `/read/a/b`) shows not-found with that tab current.
  - Screens were checked without a backend, so loaded content and signed-in states were not looked at in a browser.
