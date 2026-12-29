---
purpose: "Story 53-3: progress screen"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-3: Progress screen

**Status:** planned

## Requirement

**As a** learner, **I want** one page for my progress, **so that** I know where I am.

### Acceptance criteria

- [ ] Each user in the README table gets the frame named there.
- [ ] "Say" shows "not counted yet", never a number.
- [ ] The old summary card and its hook are removed.

### Screens

| Screen             | Frame                                                     | Controls (variant · text → target)                                                  | States         | Value sources |
| ------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------- | ------------- |
| `progress`         | title with Menu, skill card, week card, two buttons, tabs | secondary · Quizzes and past exams -> `exams`; secondary · HSK level view -> `/hsk` | default        | summary       |
| `progress-empty`   | title with Menu, notice, tabs                             | primary · Start -> `/session`                                                       | default        | summary       |
| `progress-guest`   | title with Menu, notice, tabs                             | primary · Create account -> `register`; secondary · Sign in -> `login`              | default        | —             |
| `progress-loading` | title with Menu, two skeletons, tabs                      | —                                                                                   | loading        | —             |
| `progress-error`   | title with Menu, notice, tabs                             | primary · Try again                                                                 | error, offline | —             |

### Rules

- Card lines: "HSK 1, of N words:", "Hear A · Read C", "Say not counted yet", "Write D of M characters", "This week: X days, Y reviews".
- One day and one review read "1 day", "1 review".
- An ended sign-in shows the existing sign-in-expired handling, not the guest frame.

## Verification

| Command | Result |
| ------- | ------ |

## Status

- Commits: —
