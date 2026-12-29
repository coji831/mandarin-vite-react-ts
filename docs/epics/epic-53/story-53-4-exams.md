---
purpose: "Story 53-4: past exams and quizzes"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-4: Past exams and quizzes

**Status:** planned

## Requirement

**As a** learner, **I want** my past exams and quizzes listed, **so that** I can see my scores.

### Acceptance criteria

- [ ] `/progress/exams` lists completed mock exams and quizzes, newest first, with score and date.
- [ ] No "See results" control is drawn.
- [ ] A guest at `/progress/exams` lands on `/progress`.

### Screens

| Screen          | Frame                                         | Controls (variant · text → target)                                                                           | States         | Value sources |
| --------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------- | ------------- |
| `exams`         | Back + title, result cards, two buttons, tabs | secondary · Back -> `progress`; secondary · New mock exam -> `/hsk`; secondary · Take a quiz -> `/test/quiz` | default        | attempts      |
| `exams-empty`   | Back + title, notice, two buttons, tabs       | as `exams`                                                                                                   | empty          | —             |
| `exams-loading` | Back + title, skeletons, tabs                 | secondary · Back                                                                                             | loading        | —             |
| `exams-error`   | Back + title, notice, tabs                    | secondary · Back; primary · Try again                                                                        | error, offline | —             |

### Rules

- Mock row: "HSK 1 mock · 32 of 40" plus the part and date. Quiz row: quiz name, score of maximum, date.
- Every quiz type has a learner-facing name; an unknown type reads "Quiz".
- Up to 20 of each, the newest; if one of the two requests fails, the whole page shows the error frame.

## Verification

| Command | Result |
| ------- | ------ |

## Status

- Commits: —
