---
purpose: "Story 50-4: Every page stays reachable"
status: active
last-verified: 2026-12-26
type: story
---

# Story 50-4: Every page stays reachable

**Status:** completed

## Requirement

**As a** learner, **I want** every page that exists today to stay one or two taps away, **so that** removing the old menu loses nothing.

The Learn group and the practices hub go away, so their pages need links.

### Acceptance criteria

- [x] Library links to radicals, grammar, sounds, idioms and foundations.
- [x] The HSK page links to writing, quiz and the path bridge; the reading list links to made-for-you.
- [x] A test walks links from the tabs and the menu and reaches every route except admin and auth.

### Rules

- Plain links on today's pages; layouts change in the owning epic.

## Verification

| Command                                                                                                                                             | Result                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run format:check`, `npm run lint`, `npm run lint:css`, `npm run build`                                                                         | Pass; lint and CSS lint report 0 errors (warnings only)                                    |
| `npm test`, `npm run test:full`                                                                                                                     | Pass; full: 360, 305 and 1 test files, no failures                                         |
| `npm run test-storybook --workspace=@mandarin/frontend`                                                                                             | Pass; 68 files, 296 tests; the `PageLinks` edge story measures every link at 44 px or more |
| `pageReachability.test.tsx` with the Library radicals link removed, then with the HSK quiz link removed                                             | Fails as intended, naming `/library/radicals` and `/test/quiz`; passes with both restored  |
| `pageReachability.test.tsx` with the passage card click removed                                                                                     | Fails as intended, naming `/read/:passageId`; passes with it restored                      |
| `check:registry-stories`, `check:module-boundaries`, `check:page-inventory`, `check:closure`, `check:env-template`                                  | Pass                                                                                       |
| `design:lint`, `check:design-parity`, `check:spine-parity`, `check:class-catalog`, `check:doc-links`, `check:system-map`, `design-audit:foundation` | Pass                                                                                       |
| `npm run design-audit`                                                                                                                              | Red, KF-006 (pre-existing): 277 errors, 406 warnings, the same totals as after 50-3        |

## Status

- Commits: one, `feat(epic-50): link every page from the tabs and the menu`.
- Landed: the shared `PageLinks` row on Today (learning goal, tone check), Library (radicals, grammar, sounds,
  idioms, foundations, reference), HSK (writing, quiz, path switch), the reading list (made-for-you), Speak
  (guided prompt) and Progress (review session), and a walking test that reads the page list from the router.
- The walk clicks a passage card, "Start mock" and "Submit" for `/read/:passageId`, `/test/mock` and
  `/test/results`, which exist only after that action.
- `/profile` is linked from the Account card on Settings, so a guest has no link to it.
- Not done / limitations:
  - No visual check of the changed pages in a browser; the screen check is story 50-5.
  - Some pages are three taps away through the menu (menu, Library, then the section).
