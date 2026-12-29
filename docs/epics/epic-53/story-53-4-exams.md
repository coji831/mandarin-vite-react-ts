---
purpose: "Story 53-4: past exams and quizzes"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-4: Past exams and quizzes

**Status:** completed

## Requirement

**As a** learner, **I want** my past exams and quizzes listed, **so that** I can see my scores.

### Acceptance criteria

- [ ] `/progress/exams` lists completed mock exams and quizzes, newest first, with score and date.
- [ ] No "See results" control is drawn.
- [ ] A guest at `/progress/exams` lands on `/progress`; an ended sign-in does not.
- [ ] `GET /v1/quiz/attempts` returns only completed attempts, newest `completedAt` first, at most 20.

### Screens

| Screen          | Frame                                         | Controls (variant · text → target)                                                                           | States         | Value sources |
| --------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------- | ------------- |
| `exams`         | Back + title, result cards, two buttons, tabs | secondary · Back -> `progress`; secondary · New mock exam -> `/hsk`; secondary · Take a quiz -> `/test/quiz` | default        | attempts      |
| `exams-empty`   | Back + title, notice, two buttons, tabs       | as `exams`                                                                                                   | empty          | —             |
| `exams-loading` | Back + title, skeletons, tabs                 | secondary · Back                                                                                             | loading        | —             |
| `exams-error`   | Back + title, notice, tabs                    | secondary · Back; primary · Try again                                                                        | error, offline | —             |
| `exams-expired` | Back + title, notice, tabs                    | secondary · Back; primary · Sign in -> `login`                                                               | ended sign-in  | —             |

### Rules

- Mock row: "HSK 1 mock · 32 of 40" plus the part and date. Quiz row: quiz name, score of maximum, date.
- The route has its own guard (README, "An ended or unresolved sign-in"), a `pageChrome` entry and a title row with Back and no Menu.
- A date outside the current year shows the year.
- Check every caller of `GET /v1/quiz/attempts` before changing what it returns.
- Every quiz type has a learner-facing name; an unknown type reads "Quiz".
- Up to 20 of each, the newest; if one of the two requests fails, the whole page shows the error frame.

## Verification

| Command                                                                      | Result                                                  |
| ---------------------------------------------------------------------------- | ------------------------------------------------------- |
| `npm run check` (13 gates)                                                   | 13 pass                                                 |
| `apps/backend`: `tsc --noEmit`                                               | clean                                                   |
| `apps/backend`: `vitest run`                                                 | 377 files, 3826 tests pass                              |
| `apps/backend`: `test:integration`, disposable `pinyinpal_test`, seeded      | 69 files, 568 tests pass (the quiz list suite included) |
| `apps/frontend`: `tsc` (app config)                                          | clean                                                   |
| `apps/frontend`: `vitest run src/pages/__tests__/ProgressExamsPage.test.tsx` | 9 of 9 pass                                             |
| eslint on the progress feature, the exams page, the router and the constants | clean                                                   |

## Status

- Completed. Landed: `/progress/exams` (`ProgressExamsPage`) with its guard (guest redirected to `/progress`; an ended
  sign-in shows the expired frame, not the redirect); the rows, newest first, at most 20 of each; mock rows "HSK N mock ·
  score of total" with part and date; quiz rows with name, score of maximum and date; the Back row, "New mock exam" and
  "Take a quiz" controls; no "See results"; if either read fails the whole page shows the error frame.
- `GET /v1/quiz/attempts` now returns completed attempts only, newest `completedAt` first, at most 20. Its callers were
  checked before the change: the backend controller and its test; the frontend `getQuizAttempts` has no caller. The
  exam history is not changed on the server; the page takes the newest 20.
- Choices made here, not in the plan: the learner-facing quiz names ("Tone quiz", "Typing quiz", "Reading quiz" and so
  on; "Quiz" for an unknown type); the part names "Listening" and "Reading". The owner should confirm the copy.
- Page inventory: `/progress/exams` is listed as `ProgressExamsPage` with the settings archetype, as `/progress` is.
- Commits: —
