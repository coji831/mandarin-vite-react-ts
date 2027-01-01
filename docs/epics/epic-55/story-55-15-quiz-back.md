# Story 55-15: "Back to quizzes" fix (frontend)

**Status:** completed

## Requirement

**As a** learner in a quiz with no questions, **I want** "Back to quizzes" to take me back, **so that** I am not stuck
(50 carry-in: the button does nothing in four quiz empty states).

### Acceptance criteria

- [x] "Back to quizzes" navigates to the quiz list in each of the five empty states: `ClozeQuestionView`,
      `ComprehensionQuestionView`, `DictationQuestionView`, `SentenceBuilderView`, plus `ToneJudgmentView` (verify: component
      tests in `apps/frontend/src/features/quiz/components/formats/__tests__`). Confirmed count: four inert views were fixed;
      `ComprehensionQuestionView` already navigated and is covered by the same test.
- [x] The button keeps its accessible name "Back to quizzes" (verify: existing test at `ComprehensionQuestionView.test.tsx`).

### Rules

- Navigation uses the route constant from `paths.ts`; no path string in the component.
- Scope is the empty-state buttons only; no quiz logic changes.

## Verification

| Command                                                                    | Result                                                                       |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `npm run test` (in `apps/frontend`, full vitest run)                       | pass: 434 files, 3136 tests                                                  |
| Targeted: `vitest run` on `features/quiz/components/formats` and `results` | pass: 8 files, 45 tests, including `BackToQuizzes.test.tsx` (5 empty states) |
| `npm run check`                                                            | pass: 14 of 14 gates                                                         |
| `npm run check:registry-stories`                                           | pass: 45 shared components                                                   |
| `npm run lint`                                                             | pass: 0 errors (34 pre-existing warnings, none in touched files)             |
| `npm run build`                                                            | pass                                                                         |
| `npm run format:check`, `npm run lint:css --workspace=@mandarin/frontend`  | pass (0 errors)                                                              |
| `npm run design-audit`                                                     | repo-wide findings pre-existing; 0 findings in touched files                 |

## Status

- Commits: `fix(epic-55): back to quizzes navigates in quiz empty states` navigates from the four inert empty states
  (`ClozeQuestionView`, `DictationQuestionView`, `SentenceBuilderView`, `ToneJudgmentView`) to `test_quiz`; the unused
  `onExit` prop is removed. Confirmed count: 4 fixed of the 5 views named in the story; `ComprehensionQuestionView` already
  navigated. `QuizResults` already navigates and is not an empty state.
- Not done / limitations: none in scope. The `design-audit` repo-wide findings are not in this change.
