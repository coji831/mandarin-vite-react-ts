---
purpose: "Story 35-12 — ComprehensionQuestionView on the existing quiz route and the A28(1) ReviewPicker split out of ReviewView"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-12: Q8 Comprehension FE View + A28(1) `ReviewPicker` Split

**Status:** planned

## Requirement

**As a** learner, **I want** the typed comprehension question rendered on the existing quiz route and
the picker kept out of `ReviewView`, **so that** Q8 renders and Review stays the canonized Focus
surface.

`ReviewView` still renders `ReviewPicker` at `:106` (`case "pick"`) even though `ReviewPage` already
hosts the picker on its own overview route (P12; A28(1)).

### Acceptance criteria

- [ ] `ComprehensionQuestionView` in `features/quiz/components/formats/` (`Input` + `Button`, states
      default/hover/focus-visible/active/disabled/loading/empty/error/edge), registered under
      `comprehension` in `QUESTION_VIEWS` + phase-3 `PHASE_CONFIGS`. _Verify: RTL tests + registry
      check._
- [ ] RTL test renders the typed input and submits a typed answer (AC8 render half); Enter submits
      with the IME composition guard (`isComposingKey`), Submit disabled until non-empty, heading
      focus on question swap. _Verify: RTL test._
- [ ] `ReviewView` no longer imports or renders `ReviewPicker` (`case "pick"` deleted); the picker
      stays on `ReviewPage`; tests updated (A28(1)). _Verify: RTL tests + grep._
- [ ] The comprehension strategy is added to the existing feedback strategy sets/copy. _Verify: unit
      test._

### Rules

- Do not nest `FeedbackView` inside `ComprehensionQuestionView` — it stays the router-level `FEEDBACK`
  phase state; choice questions reuse `MultipleChoiceView` as-is.
- Do not touch the 9 existing quiz formats (non-goal); no new registry entry — the container is a
  feature container.
- No new route: `/practices/quiz?type=comprehension` on the existing `QuizSessionPage`; new container
  uses `Box`, no raw `<div>` wrappers; anti-slop (no gradient, glass, glow, emoji, raw shadows or
  hardcoded values).

## Verification

| Command                         | Result                    |
| ------------------------------- | ------------------------- |
| `npm run test:changed:frontend` | pending — filled at close |
| `npm run build:frontend`        | pending — filled at close |
| `npm run format:check:changed`  | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: comprehension FE view only; the 9 existing formats are untouched.
