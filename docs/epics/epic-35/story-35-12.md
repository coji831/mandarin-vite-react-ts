---
purpose: "Story 35-12 — ComprehensionQuestionView on the existing quiz route and the A28(1) ReviewPicker split out of ReviewView"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-12: Q8 Comprehension FE View + A28(1) `ReviewPicker` Split

**Status:** completed

## Requirement

**As a** learner, **I want** the typed comprehension question rendered on the existing quiz route and
the picker kept out of `ReviewView`, **so that** Q8 renders and Review stays the canonized Focus
surface.

`ReviewView` still renders `ReviewPicker` at `:106` (`case "pick"`) even though `ReviewPage` already
hosts the picker on its own overview route (P12; A28(1)).

### Acceptance criteria

- [x] `ComprehensionQuestionView` in `features/quiz/components/formats/` (`Input` + `Button`, states
      default/hover/focus-visible/active/disabled/loading/empty/error/edge), registered under
      `comprehension` in `QUESTION_VIEWS` + phase-3 `PHASE_CONFIGS`. _Verify: RTL tests + registry
      check._ — Feature container composes spine `Box`/`Input`/`Alert`/`Empty`/`Spinner` + shared
      `Button`; typed branch renders the prompt/sentence + labelled `Input` + Submit, choice branch
      reuses `MultipleChoiceView` as-is; empty (`Empty` + exit), loading (`aria-busy` + spinner +
      `aria-disabled`), inline error (`Alert tone="error"` + Try again), graded edge via router-level
      `FeedbackView` (never nested). Registered under `comprehension` in `QUESTION_VIEWS` + phase-3
      `PHASE_CONFIGS` (`quizLabel` "Comprehension"); no new registry entry (scope D1) and no new CSS.
- [x] RTL test renders the typed input and submits a typed answer (AC8 render half); Enter submits
      with the IME composition guard (`isComposingKey`), Submit disabled until non-empty, heading
      focus on question swap. _Verify: RTL test._ — `ComprehensionQuestionView.test.tsx` covers the
      typed prompt/label, Submit `aria-disabled` until non-empty, Enter with `isComposing`/`keyCode
229` ignored, heading focus on `currentIndex` swap, submitting lock (`aria-disabled`, never
      `disabled`), store-error `Alert`, choice branch (`MultipleChoiceView` option → choice text + 0),
      and empty state; `ComprehensionStrategy.test.ts` pins the strategy normalisation and the
      server-graded typed rule (local evaluation never claims `true`).
- [x] `ReviewView` no longer imports or renders `ReviewPicker` (`case "pick"` deleted); the picker
      stays on `ReviewPage`; tests updated (A28(1)). _Verify: RTL tests + grep._ — `ReviewPicker`
      import and `case "pick"` removed; the pre-auto-start `pick` frame renders the existing
      `LoadingScreen`; `ReviewView.test.tsx` asserts no picker/Start Review on that frame; grep finds
      `ReviewPicker` only in `ReviewPage`, the barrel, and its own tests.
- [x] The comprehension strategy is added to the existing feedback strategy sets/copy. _Verify: unit
      test._ — `comprehension` added to `AUTHORED_ANNOUNCEMENT_STRATEGIES`; `FeedbackView` names "The
      answer is …" for comprehension; `FeedbackView.test.tsx` pins the set membership and copy;
      `quizSessionStore.test.ts` pins server-authoritative feedback (`feedbackFor`) for typed
      answers.

### Rules

- Do not nest `FeedbackView` inside `ComprehensionQuestionView` — it stays the router-level `FEEDBACK`
  phase state; choice questions reuse `MultipleChoiceView` as-is.
- Do not touch the 9 existing quiz formats (non-goal); no new registry entry — the container is a
  feature container.
- No new route: `/practices/quiz?type=comprehension` on the existing `QuizSessionPage`; new container
  uses `Box`, no raw `<div>` wrappers; anti-slop (no gradient, glass, glow, emoji, raw shadows or
  hardcoded values).

## Verification

| Command                                                                                           | Result                                                                                                                                    |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:changed:frontend`                                                                   | Pass — 118 files / 862 tests                                                                                                              |
| `npm run build:frontend`                                                                          | Pass — `tsc -b && vite build`, 0 type errors                                                                                              |
| `npm run format:check:changed`                                                                    | Pass — every changed file is formatted                                                                                                    |
| `npm run lint`                                                                                    | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                       |
| `npm run build`                                                                                   | Pass — backend + frontend + shared-utils build (exit 0)                                                                                   |
| `npm test`                                                                                        | Pass — frontend 118 files / 862 tests; shared-constants 9 / 73; shared-utils 3 / 82; backend no changed test files; shared-types no tests |
| `cd apps/frontend && npx vitest run --project='!storybook' src/features/quiz src/features/review` | Pass — 33 files / 216 tests                                                                                                               |
| `npm run check:registry-stories`                                                                  | Pass — 42 shared components; no registry entry for the feature container (scope D1)                                                       |
| `npm run check:page-inventory`                                                                    | Pass — 23 entries (21 conforming, 2 pre-existing diverges `/learn`, `/learn/basic`)                                                       |
| `npm run design-audit:foundation`                                                                 | Pass — 0 page-anatomy, mode/chrome or session/route findings                                                                              |
| `npm run check:design-parity`                                                                     | Pass — 45 token/var pairs                                                                                                                 |
| `npm run check:module-boundaries`                                                                 | Pass — shared never imports features/modules; naming guard clean                                                                          |
| `npm run check:doc-links`                                                                         | Pass — spine canary re-pinned (137 direct spine imports); 127/127 baseline, 0 new, 0 stale                                                |
| Storybook project (`--project=storybook`) for new/edited stories                                  | N/A — the quiz formats have no existing stories and the feature container has no registry entry, so no story was added (no page story)    |

## Status

- Commits: `feat(story-35-12): add comprehension quiz view and split review picker`.
- Landed: `comprehension` added to FE `StrategyType`, `QUESTION_VIEWS`, `PHASE_CONFIGS` (phase 3),
  `QUIZ_STRATEGIES` (`ComprehensionStrategy`), `QUIZ_LABELS` and `AUTHORED_ANNOUNCEMENT_STRATEGIES`;
  `ComprehensionStrategy` requires/passes `passageId`, normalises the backend comprehension shape
  (`prompt`/`options` for `MultipleChoiceView`, preserves `question`/`sentence`/`answerMode`/
  `acceptedAnswers`), grades choice locally while typed evaluation never claims a verdict true and
  exposes `feedbackFor` for the server-authoritative sentence; `ComprehensionQuestionView` container
  (typed label/input/Submit, IME-guarded Enter, heading focus, empty/loading/error states, choice
  branch reuses `MultipleChoiceView` as-is; `FeedbackView` stays router-level; no raw `<div>`/new
  CSS); `passageId` query source (`SEARCH_PARAMS.passageId`) threaded `QuizPage` → `QuizSessionPage`
  → `useQuizEngine` → store → `quizService.fetchQuestions`/`createQuizAttempt` (attempt `passageId`
  is what enables server-side typed grading); `FeedbackView` comprehension copy; A28(1)
  `ReviewPicker` removed from `ReviewView`; `MultipleChoiceView` empty-meaning label guard for the
  reused choice branch; tests for view, strategy, router dispatch, store, service, feedback copy,
  `QuizPage`/`QuizSessionPage` `passageId` threading, `useQuizCard` phase 3, and `ReviewView` picker
  removal; quiz and review `design.md` docs updated; `spine-usage.md` canary bumped to 137.
- Not done / limitations: no Storybook story (quiz formats have no stories; feature container has no
  registry entry). Comprehension sessions are reached with `?type=comprehension&passageId=<id>`; the
  Practices card CTA supplies only `?type=comprehension`, so with no `passageId` the session surfaces
  the error state ("Comprehension requires a passageId") — no passage-selection route or readers
  cross-import was invented. Guest typed grading uses the backend's session-local mock comparison
  against the canonical `correctAnswer`; accepted-answer variants are server-graded for registered
  users only. The 9 existing formats are untouched apart from the one-line empty-meaning label guard
  in `MultipleChoiceView` required to reuse it as-is.
