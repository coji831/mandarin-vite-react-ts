---
purpose: "Story 49-4 - wire the script preference into reader, practice and review surfaces"
status: planned
last-verified: 2026-12-23
type: story
---

# Story 49-4: Reader, practice and review wiring

**Status:** planned

## Requirement

**As a** learner, **I want** reader, practice and review to show my chosen script, **so that** the preference holds where I study.

Owner of the work: frontend-engineer. Needs 49-3. Delivers epic AC1. Decisions D6 to D8 apply.

### Acceptance criteria

- [ ] Switching the script changes the text on the listed surfaces; simplified mode is unchanged.
- [ ] A traditional typed answer is graded correct, and simplified-mode grading is unchanged (tests).
- [ ] TTS input, ids and request bodies stay simplified (asserted in tests).
- [ ] The features are swept for missed Han text and a surface table is recorded for `epic-close`.

### Rules

Surfaces (under `apps/frontend/src/features/` unless marked shared; `.tsx` names):

- `readers/components`: SentenceDisplay, ReadingView, WordPopover, PassageCard, ReaderLibrary, ImeDrillView, PivotPreviewPanel, PivotReadinessView.
- `quiz/components`: QuestionView, MultipleChoiceView, FeedbackView, results/QuizResults, ime-input/IMEQuestionView, inputs/PinyinToneInput.
- `quiz/components/formats`: ClozeQuestion and ClozeQuestionView, ComprehensionQuestionView, SentenceBuilderQuestion and SentenceBuilderView, DictationQuestionView, ToneJudgmentView.
- `review/components`: ReviewCard, ReviewCardOptionSelect, ReviewCardPinyinInput, ReviewCardResult, ReviewCardToneSelect.
- `exam-prep`: ExamMockView. `speaking`: SpeakingSurface, SpeakingTaskCard. `speaking-guardrail`: SpeakingPromptSurface. `tone-gate`: ToneGateDrillStep, ToneGateReferenceStep. Shared: PitchRecorder.

The lists come from a pattern search and are a floor, not the limit of the sweep.

## Verification

| Command         | Result  |
| --------------- | ------- |
| `npm test`      | not run |
| `npm run build` | not run |

## Status

- Commits: none yet
- Not done / limitations: none recorded
