---
purpose: "Story 51-8: session summary and new-word screens"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-8: Summary and new words

**Status:** completed

## Requirement

**As a** learner, **I want** a summary when the run ends and to add new words, **so that** I know what I did and what comes next.

Depends on 51-6 (run core).

### Acceptance criteria

- [ ] Screens: `session-summary`, `session-new`, `session-new-answer`.
- [ ] Summary: "Session done", the run counts and next review, "One more short round" (secondary), "Back to Today"
      (primary).
- [ ] A new word shows "New word · N left at HSK 1", then the same front and answer controls as a review.

### Screens

| Screen               | Frame                                                                                                                                                                                                                                       | Controls (variant · text → target)                                                                                                                                                                                       | States                                                                                                                                              | Value sources                                                                                                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `session-summary`    | "Session done"; card "14 reviewed · 3 moved up · 1 story read" and "Next review: tomorrow, about 10 words"                                                                                                                                  | `Button` `secondary` "One more short round" → `session-front`; `Button` `secondary` "Save by creating an account" → `register` (epic 52, Later difference for guests); `Button` `primary` "Back to Today" → `today-done` | Button set: default, hover, focus, pressed, disabled, loading. Empty: not applicable (the summary always has counts, zero counts are shown as zero) | "14 reviewed" and "1 story read": this run's activity totals; "3 moved up": ratings that lengthened an interval; "about 10 words": `SrsCardState` rows due the next day. The summary reads activity totals only; Progress counts are 53 |
| `session-new`        | title row with "New word · 120 left at HSK 1"; large character 朋友                                                                                                                                                                         | `Button` `secondary` Close → `hsk-resume` (epic 55 screen; until 55 ships, `today-everyday` (decided, question 11)); `Button` `secondary` "Skip this"; `Button` `primary` "Show answer" → `session-new-answer`           | Button set as above                                                                                                                                 | "120 left at HSK 1": `Word.hskLevel` 1 rows with no review record for the learner; the word 朋友 from `Word`                                                                                                                            |
| `session-new-answer` | "péngyou · friend"; `Button` `secondary` "Report" drawn disabled (opens `feedback`; enabled by epic 57, Later difference); `Button` `secondary` "Again" → `session-read`; "Good" and "Easy" → `session-read-rated`; h2 "Read" with the grid | Button set as above                                                                                                                                                                                                      | as above                                                                                                                                            | pinyin and gloss from `Word`; rating through `ratingOutbox` if the send fails                                                                                                                                                           |

### Rules

- The summary reads activity totals only; Progress counts are epic 53.

## Verification

| Command                                                                                                              | Result                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_OPTIONS=--no-experimental-webstorage npm run test:full`                                                        | passes: 367/367 backend files (3727 tests), 330/330 frontend files (2637 tests), 1/1 shared-utils file (16 tests); run with NODE_OPTIONS=--no-experimental-webstorage (Node 26 exposes a global localStorage that breaks jsdom tests)   |
| `NODE_OPTIONS=--no-experimental-webstorage npx vitest run src/features/session src/pages/session` (in apps/frontend) | 16/16 files, 118 tests: the run hook (new word, summary counts, reload), runStep numbers and transitions, the run service new-word scan, the new-word bodies, the summary and its buttons, the view through the new word to the summary |
| `npm run build`                                                                                                      | passes (`tsc -b` and vite)                                                                                                                                                                                                              |
| `npm run lint`                                                                                                       | 0 errors; no warnings in the files this story touched                                                                                                                                                                                   |
| `npm run lint:css --workspace=@mandarin/frontend`                                                                    | 0 errors; the 6 warnings are outside the files this story touched                                                                                                                                                                       |
| `npm run format:check`                                                                                               | all matched files pass                                                                                                                                                                                                                  |
| `npm run check:page-inventory`, `npm run check:module-boundaries`, `npm run check:registry-stories`                  | pass; page inventory 30 entries (30 conform, 0 diverge)                                                                                                                                                                                 |
| `npm run design-audit`                                                                                               | no errors in the touched files; advisory warnings only (the hanzi glyph heading, the gap rhythm shared with `RunSteps.tsx`)                                                                                                             |
| `npm run design-audit:foundation`                                                                                    | mode/chrome findings on `pageChrome.ts` for `/session` (browse vs focus): not touched by this story; from the 51-6 route change, not fixed here (out of 51-8 scope)                                                                     |

## Status

- Commits: recorded by `npm run epic:close`
- Landed: the summary replaces the 51-6 placeholder (`SessionSummary`): "Session done", the card with "N reviewed · N
  story read" from the run's own counts, "One more short round" (a new run), "Save by creating an account" (register,
  stub) and "Back to Today" (primary, to Today). The new word (`fetchNewRunWord`: the first word of the word queue with
  `studyCount` 0, signed in only) joins the queue after the due items: `session-new` (the word large, "New word", Close,
  "Skip this" to read, "Show answer") and `session-new-answer` (the gloss, "Report" drawn disabled, "Read" heading, Again
  to read, Good and Easy to read-rated).
- Decided here, to confirm: "Skip this" on `session-new` goes to read, as on `session-front` (the story gives no target).
  The new-answer "Read" heading is drawn above the rating row, reading the frame's "h2 'Read' with the grid" literally.
- Not done / limitations:
  - stub: "3 moved up" is not drawn; the run keeps only the rating answer, not each item's interval before the rating.
    Replaced by epic 53.
  - stub: "about 10 words" is not drawn; no endpoint counts the next day's `SrsCardState` rows. "Next review: tomorrow"
    is drawn without a count. Replaced by epic 53.
  - stub: "N left at HSK 1" shows "New word" only; no HSK 1 count source. Replaced by epic 55.
  - the new word is the first unstudied word of the word queue, not filtered to HSK 1; the queue has no HSK filter.
    Replaced by epic 55.
  - stub: "Report" is drawn disabled; replaced by epic 57.
  - guests get no new word (the run ends after the due items); the guest's account button is 52.
- Pinned by tests: `components/__tests__/SessionSummary.test.tsx` (the moved-up and next-review counts are not drawn;
  "Save by creating an account" routes to register), `components/__tests__/NewWordSteps.test.tsx` (no HSK count;
  "Report" disabled), `components/__tests__/SessionRunView.summary.test.tsx` (the view through the new word to the
  summary).
