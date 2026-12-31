# Story 55-15: "Back to quizzes" fix (frontend)

**Status:** planned

## Requirement

**As a** learner in a quiz with no questions, **I want** "Back to quizzes" to take me back, **so that** I am not stuck
(50 carry-in: the button does nothing in four quiz empty states).

### Acceptance criteria

- [ ] "Back to quizzes" navigates to the quiz list in each of the four empty states: `ClozeQuestionView`,
      `ComprehensionQuestionView`, `DictationQuestionView`, `SentenceBuilderView`, plus `ToneJudgmentView` (verify: component
      tests in `apps/frontend/src/features/quiz/components/formats/__tests__`).
- [ ] The button keeps its accessible name "Back to quizzes" (verify: existing test at `ComprehensionQuestionView.test.tsx`).

### Rules

- Navigation uses the route constant from `paths.ts`; no path string in the component.
- Scope is the empty-state buttons only; no quiz logic changes.

## Verification

| Command                             | Result                                 |
| ----------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/frontend`) | <pass, or the key line of the failure> |
| `npm run check`                     | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
