---
purpose: "Story 49-4 - wire the script preference into reader, practice and review surfaces"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 49-4: Reader, practice and review wiring

**Status:** completed

## Requirement

**As a** learner, **I want** reader, practice and review to show my chosen script, **so that** the preference holds where I study.

Owner of the work: frontend-engineer. Needs 49-3. Delivers epic AC1. Decisions D6 to D8 apply.

### Acceptance criteria

- [x] Switching the script changes the text on the listed surfaces; simplified mode is unchanged.
- [x] A traditional typed answer is graded correct, and simplified-mode grading is unchanged (tests).
- [x] TTS input, ids and request bodies stay simplified (asserted in tests).
- [x] The features are swept for missed Han text and a surface table is recorded for `epic-close`.

### Rules

Surfaces (under `apps/frontend/src/features/` unless marked shared; `.tsx` names):

- `readers/components`: SentenceDisplay, ReadingView, WordPopover, PassageCard, ReaderLibrary, ImeDrillView, PivotPreviewPanel, PivotReadinessView.
- `quiz/components`: QuestionView, MultipleChoiceView, FeedbackView, results/QuizResults, ime-input/IMEQuestionView, inputs/PinyinToneInput.
- `quiz/components/formats`: ClozeQuestion and ClozeQuestionView, ComprehensionQuestionView, SentenceBuilderQuestion and SentenceBuilderView, DictationQuestionView, ToneJudgmentView.
- `review/components`: ReviewCard, ReviewCardOptionSelect, ReviewCardPinyinInput, ReviewCardResult, ReviewCardToneSelect.
- `exam-prep`: ExamMockView. `speaking`: SpeakingSurface, SpeakingTaskCard. `speaking-guardrail`: SpeakingPromptSurface. `tone-gate`: ToneGateDrillStep, ToneGateReferenceStep. Shared: PitchRecorder.

The lists come from a pattern search and are a floor, not the limit of the sweep.

## Surface table

| Surface                                                                                                                                               | Converted / deliberately not                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Reader: SentenceDisplay, ReadingView (title, completion, next passage), PassageCard, WordPopover (glyph, gloss, dialog name), ImeDrillView candidates | converted                                                                    |
| Reader: ReaderLibrary                                                                                                                                 | not itself: titles are painted by PassageCard                                |
| Reader: PivotPreviewPanel, PivotReadinessView, ReaderCoachmark, AudioControlBar                                                                       | not: no Chinese content                                                      |
| Quiz: QuestionView, MultipleChoiceView, FeedbackView, QuizResults, IMEQuestionView (candidates, hints, picked glyph)                                  | converted (`radical()` for radical-gate and phonetic components)             |
| Quiz: Cloze, SentenceBuilder, ToneJudgment, Dictation and Comprehension views                                                                         | converted (values and request bodies stay simplified)                        |
| Quiz session live region and audio-failure text fallback (QuizSessionPage, AudioWindowCue; swept in)                                                  | converted                                                                    |
| Quiz: PinyinToneInput, QuizCard, CategoryBreakdown; the dictation "You typed" echo                                                                    | not: pinyin or English; the echo is the learner's own input                  |
| Review: ReviewCardPinyinInput, ToneSelect, Result, OptionSelect                                                                                       | converted (`radical()` for radical items)                                    |
| Review: ReviewCard, ReviewView, ReviewPicker, ReviewComplete                                                                                          | not: paint no Chinese (ReviewView only flags radical items for the fallback) |
| Exam prep: ExamMockView prompt and options                                                                                                            | converted                                                                    |
| Speaking: SpeakingSurface (title, announcements; swept in), SpeakingTaskCard (model audio name), SpeakingScoreFeedback (server text; swept in)        | converted                                                                    |
| Speaking guardrail: SpeakingPromptSurface                                                                                                             | not: its prompts are English                                                 |
| Tone gate: drill pair, reference examples, failing pairs                                                                                              | converted (the recorder slot's `pairText` stays simplified data)             |
| PitchRecorder (verdict summary, syllable labels)                                                                                                      | converted                                                                    |
| Chip glyphs (`.sp-chip__glyph`)                                                                                                                       | `--sp-font-hanzi` follows `--font-hanzi` under `:lang(zh-Hant)`              |

`lang="zh-Hant"` is set on Chinese-only elements. Strings mixed with English (radio labels, `Card` props,
announcements) keep the page language.

## Verification

| Command                                             | Result                |
| --------------------------------------------------- | --------------------- |
| `npm run format:check`                              | pass                  |
| `npm run lint`                                      | 0 errors, 32 warnings |
| `npm run lint:css --workspace=@mandarin/frontend`   | 0 errors, 6 warnings  |
| `npm run build`                                     | pass                  |
| `npm test`                                          | pass (changed scope)  |
| `npm run check:commit-message`                      | pass                  |
| Frontend vitest, touched features, pages and shared | 1454 passed           |

## Status

- Typed answers (IME and typed comprehension) go through `useHanzi().answer(typed, expected)` (D8). Review fix:
  the earlier IME special case did not accept 著 for 着 with the shipped map, which carried neither direction of
  that pair. The map now lists such pairs in `aliases`, and the tests run against the committed map.
- Not done / limitations: matching is by character, not by sense, so any traditional form CC-CEDICT pairs with an
  expected character is accepted in that position (for example 乾 wherever 干 is expected). A form CC-CEDICT does
  not pair with the character, or marks only as a "variant of", stays as typed.
