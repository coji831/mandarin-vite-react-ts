---
purpose: "Epic 53 pack: Progress"
status: active
last-verified: 2026-12-29
type: epic
---

# Epic 53: Progress

**Status:** planned

## Goal

A learner sees what they have studied, by skill and by week. Today the page shows only foundation sections and
radicals, so daily study does not appear anywhere.

## Scope

**In:** `progress`, `progress-empty`, `exams` and their loading and error states; the study-activity definition;
`today-back` and the speaking nudge reading it.

**Out:** per-word speaking -> 56; "See results" and the HSK goal -> 55; reader steps -> 54; foundation and radical
pages -> 57.

## Seam contracts

- `GET /v1/progress/summary?tzOffsetMinutes=` (signed in) -> `ProgressSummary` in `packages/shared-types`:
  `{ level: 1, words: { total, hear, say: null, read }, characters: { total, write }, week: { days, reviews },
hasActivity }` — used by the Progress page.
- **Study activity** (roadmap contract "What counts as activity for Progress"), one list in the backend, used by 51,
  54, 55 and 56: card ratings, finished quizzes, finished mock exams, reading, speaking logs, a finished listening
  practice. A later epic adds its action to this list.
- `daysSinceLastReview` in the daily step list is renamed `daysSinceLastActivity` — used by Today.
- Route `/progress/exams`, owned by the Progress tab.

## Values and where they come from

| Value on screen        | Source                                                                  | Rule                                                          |
| ---------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------- |
| "HSK 1, of N words"    | `WordHskLevel`, level 1                                                 | counted, never written into the text                          |
| Read                   | `SrsCardState`, `word`, `digital_recognition`                           | level 1 words with `correctCount` > 0                         |
| Hear                   | `SrsCardState`, `word`, `audio_spoken`                                  | same rule; today only reader saves write it, so it starts low |
| Say                    | none                                                                    | **stub**, shown as "Say not counted yet"; replaced by epic 56 |
| Write, of N characters | `SrsCardState`, `character`, `handwriting`; `CharacterHskLevel` level 1 | `correctCount` > 0                                            |
| This week: days        | study activity, Monday to now, the learner's local time                 | distinct local dates                                          |
| This week: reviews     | `review_rating` events in the same week                                 | count                                                         |
| Mock exam rows         | `GET /v1/exam-prep/attempts`                                            | level, part, score, date; newest first                        |
| Quiz rows              | `GET /v1/quiz/attempts`                                                 | completed only; type, score, date; newest first               |

No database migration. A new activity type, `listening_practice_completed`, is added to the event schema.

## Each kind of user

| User                      | Progress tab                                                      | `/progress/exams`        |
| ------------------------- | ----------------------------------------------------------------- | ------------------------ |
| Guest                     | `progress-guest`: invite to create an account; no request is sent | redirects to `/progress` |
| New account, nothing done | `progress-empty`                                                  | `exams-empty`            |
| Has activity              | `progress`; zeros are real zeros                                  | list                     |
| Offline or a failed load  | `progress-error` with "Try again"; never zeros                    | `exams-error`            |

Stale saved data: nothing from this epic is kept on the device; each visit reads again.

## Impact

- `ProgressPage`, `ProgressSummaryCard` and `useProgressSummary` are replaced. The foundation-section and radical
  counts leave this page; they stay on their own pages.
- `ReviewLog` is read by the speaking nudge and by nothing that writes it, so the nudge sees no card study. It reads
  study activity instead. The table stays.
- `today-back` appears after 3 days with no study activity, not only no card ratings.

## Stubs

| Stub                            | Why                                                                    | Unblocked by |
| ------------------------------- | ---------------------------------------------------------------------- | ------------ |
| "Say not counted yet"           | no per-word record of a learner speaking; judging it needs a person    | epic 56      |
| No "See results" on a past exam | only level, part and score are stored; the results screen is epic 55's | epic 55      |

## Stories

| #    | Story                                         | Status  | Commit |
| ---- | --------------------------------------------- | ------- | ------ |
| 53-1 | [Study activity](story-53-1-activity.md)      | planned | —      |
| 53-2 | [Progress numbers](story-53-2-summary.md)     | planned | —      |
| 53-3 | [Progress screen](story-53-3-screen.md)       | planned | —      |
| 53-4 | [Past exams and quizzes](story-53-4-exams.md) | planned | —      |
| 53-5 | [Screen check](story-53-5-screen-check.md)    | planned | —      |

## Acceptance criteria

- [ ] After one daily session on a new account, Read and "This week" are above zero (walk on a real backend).
- [ ] A day with only a mock exam, a quiz or listening practice counts as a study day.
- [ ] No number is shown when its source failed to load.
- [ ] The screens match their frames (`EPIC=53` `e2e:screens` green).

No criterion needs a person to judge sound or speech.

## Decisions

- **Four skills, stub what needs a person (2026-12-29)** — owner: show Hear, Say, Read and Write; Say is a stub.
- **Counted = right at least once (2026-12-29)** — owner.
- **Any study action counts (2026-12-29)** — owner; "reviews" counts card ratings only; the week starts Monday.
- **Past exams list scores only (2026-12-29)** — owner.
- **Level 1 is fixed** until epic 55 adds the HSK goal; the frame draws "HSK 1".

## Design note

Spine `Box`, `Button`, `Alert`, `Skeleton`; no new component. Frames to approve with this plan, beyond the three the
roadmap drew: `progress-guest`, `progress-loading`, `progress-error`, `exams-empty`, `exams-loading`, `exams-error`,
and two changes: the "Say not counted yet" wording on `progress`, and quiz rows with "Take a quiz" on `exams`.
