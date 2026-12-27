---
purpose: "Story 51-8: session summary and new-word screens"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-8: Summary and new words

**Status:** planned

## Requirement

**As a** learner, **I want** a summary when the run ends and to add new words, **so that** I know what I did and what comes next.

Depends on 51-6 (run core).

### Acceptance criteria

- [ ] Screens: `session-summary`, `session-new`, `session-new-answer`.
- [ ] Summary: "Session done", the run counts and next review, "One more short round" (secondary), "Back to Today"
      (primary).
- [ ] A new word shows "New word · N left at HSK 1", then the same front and answer controls as a review.

### Screens

| Screen               | Frame                                                                                                                                                                                                        | Controls (variant · text → target)                                                                                                                                                                                       | States                                                                                                                                              | Value sources                                                                                                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `session-summary`    | "Session done"; card "14 reviewed · 3 moved up · 1 story read" and "Next review: tomorrow, about 10 words"                                                                                                   | `Button` `secondary` "One more short round" → `session-front`; `Button` `secondary` "Save by creating an account" → `register` (epic 52, Later difference for guests); `Button` `primary` "Back to Today" → `today-done` | Button set: default, hover, focus, pressed, disabled, loading. Empty: not applicable (the summary always has counts, zero counts are shown as zero) | "14 reviewed" and "1 story read": this run's activity totals; "3 moved up": ratings that lengthened an interval; "about 10 words": `SrsCardState` rows due the next day. The summary reads activity totals only; Progress counts are 53 |
| `session-new`        | title row with "New word · 120 left at HSK 1"; large character 朋友                                                                                                                                          | `Button` `secondary` Close → `hsk-resume` (epic 55 screen; until 55 ships, `today-everyday` (decided, question 11)); `Button` `secondary` "Skip this"; `Button` `primary` "Show answer" → `session-new-answer`           | Button set as above                                                                                                                                 | "120 left at HSK 1": `Word.hskLevel` 1 rows with no review record for the learner; the word 朋友 from `Word`                                                                                                                            |
| `session-new-answer` | "péngyou · friend"; `Button` `secondary` "Report" → `feedback` (epic 57, Later difference); `Button` `secondary` "Again" → `session-read`; "Good" and "Easy" → `session-read-rated`; h2 "Read" with the grid | Button set as above                                                                                                                                                                                                      | as above                                                                                                                                            | pinyin and gloss from `Word`; rating through `ratingOutbox` if the send fails                                                                                                                                                           |

### Rules

- The summary reads activity totals only; Progress counts are epic 53.

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: the guest's account button is 52.
