---
purpose: "Story 53-3: progress screen"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-3: Progress screen

**Status:** completed

## Requirement

**As a** learner, **I want** one page for my progress, **so that** I know where I am.

### Acceptance criteria

- [ ] Each user in the README table gets the frame named there.
- [ ] "Hear and Say not counted yet" is shown, never a number for either.
- [ ] Tests: auth resolving, ended sign-in and guest each show their own frame.
- [ ] The old summary card and its hook are removed.

### Screens

| Screen             | Frame                                                     | Controls (variant · text → target)                                                  | States         | Value sources |
| ------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------- | ------------- |
| `progress`         | title with Menu, skill card, week card, two buttons, tabs | secondary · Quizzes and past exams -> `exams`; secondary · HSK level view -> `/hsk` | default        | summary       |
| `progress-empty`   | title with Menu, notice, tabs                             | primary · Start -> `/session`                                                       | default        | summary       |
| `progress-guest`   | title with Menu, notice, tabs                             | primary · Create account -> `register`; secondary · Sign in -> `login`              | default        | —             |
| `progress-loading` | title with Menu, two skeletons, tabs                      | —                                                                                   | loading        | —             |
| `progress-error`   | title with Menu, notice, tabs                             | primary · Try again                                                                 | error, offline | —             |
| `progress-expired` | title with Menu, notice, tabs                             | primary · Sign in -> `login`                                                        | ended sign-in  | —             |

### Rules

- Card lines: "HSK 1, of N words:", "Read C", "Hear and Say not counted yet", "Write D of M writing-list characters", "This week: X days, Y reviews".
- One day and one review read "1 day", "1 review".
- An ended sign-in shows the banner over `progress-expired`, never the guest frame.
- The two skeletons also show while auth is resolving.

## Verification

| Command                                                                        | Result                                                                                  |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `apps/frontend`: `tsc` (app config)                                            | clean                                                                                   |
| `apps/frontend`: `vitest run src/pages/__tests__/ProgressPage.test.tsx`        | 8 of 8 pass                                                                             |
| eslint on the progress feature, the page and its test, and the route constants | clean                                                                                   |
| `apps/frontend`: full `vitest run` vs untouched HEAD                           | same 617 failing tests; none new (the working tree's failing set is a subset of HEAD's) |

## Status

- Completed. Landed: `ProgressPage` decides the frame in order (auth resolving, ended sign-in, guest, offline, loading,
  failed, empty, counts); `useProgressSummary(enabled)` reads only for a signed-in, online learner, through
  `progressSummaryService`; `ProgressViews` holds the summary and the five state frames with the wireframe copy;
  `ProgressSummaryCard` and the foundation and radical hook are removed; `progress_exams_page` (`/progress/exams`) is a
  route constant, its page arrives in 53-4.
- Deviations: the page test mocks the summary service rather than MSW. The client reads `localStorage`, which the unit
  jsdom in this repo does not provide, so every request made through the client fails in tests (see the pre-existing
  red below). No Storybook story was added for the new state views; the Today state views have none either.
- Pre-existing red, not in this story's scope: `features/today` (26 failing tests) and the frontend suite's 617 failing
  tests fail identically on untouched HEAD, for the same `localStorage` reason. They are not in known-failures.
- Commits: —
