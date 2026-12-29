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

**In:** `progress`, `progress-empty`, `exams` and their loading, error and ended-sign-in states; the study-activity
definition; `today-back` and the speaking nudge reading it; the sandhi drill saving its result.

**Out:** per-word listening and speaking records -> 56; "See results" and the HSK goal -> 55; reader steps -> 54; foundation and radical
pages -> 57.

## Seam contracts

- `GET /v1/progress/summary?tzOffsetMinutes=` (signed in) -> `ProgressSummary` in `packages/shared-types`:
  `{ level: 1, words: { total, read, hear: null, say: null }, characters: { total, write }, week: { days, reviews },
hasActivity }` — used by the Progress page.
- **Study activity** (roadmap contract "What counts as activity for Progress"), one list in the backend, used by 51,
  54, 55 and 56: card ratings, finished quizzes, finished mock exams, reading, speaking logs, a finished listening
  practice. A later epic adds its action to this list.
- `tzOffsetMinutes` is minutes **east** of UTC, the client sends `-new Date().getTimezoneOffset()` (UTC+7 is `420`).
- A new backend module, `modules/progress`, holds the study-activity reader and the summary endpoint. It reads
  through the `activity`, `exam-prep`, `readers` and `review` barrels, each adding the read method it needs; the
  assistant and speaking-guardrail modules import the reader from it. It is not put in `activity`, which `readers`
  already imports.
- `daysSinceLastReview` in the daily step list is renamed `daysSinceLastActivity` — used by Today.
- Route `/progress/exams`, owned by the Progress tab.

## Values and where they come from

| Value on screen                     | Source                                                                                                | Rule                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| "HSK 1, of N words"                 | `WordHskLevel`, level 1                                                                               | counted, never written into the text                                         |
| Read                                | `SrsCardState`, `word`, `digital_recognition`                                                         | level 1 words with `correctCount` > 0                                        |
| Hear                                | none                                                                                                  | **stub**: no screen rates listening; "Hear and Say not counted yet"; epic 56 |
| Say                                 | none                                                                                                  | **stub**, on the same line as Hear; epic 56                                  |
| Write, of N writing-list characters | `SrsCardState`, `character`, `handwriting`; `CharacterHskLevel` level 1 with `isHskHandwritingSubset` | `correctCount` > 0; both numbers over this one set (72 today, counted)       |
| This week: days                     | study activity, Monday to now, the learner's local time                                               | distinct local dates                                                         |
| This week: reviews                  | `review_rating` events in the same week                                                               | count; includes writing, typing and quiz-miss ratings                        |
| Mock exam rows                      | `GET /v1/exam-prep/attempts`                                                                          | level, part, score, date; newest first                                       |
| Quiz rows                           | `GET /v1/quiz/attempts`                                                                               | the server returns completed only, newest `completedAt` first, at most 20    |

No database migration. A new activity type, `listening_practice_completed`, is added to the shared-types list and
union and to the backend event schema. `PUT /v1/preferences/first-run` records it when it receives `toneCheck` with
`skipped: false`, which only a finished practice sends; no new route. An offline finish is not counted, and a retried
request may add a second event, which changes no day count.

## Each kind of user

| User                      | Progress tab                                                      | `/progress/exams`        |
| ------------------------- | ----------------------------------------------------------------- | ------------------------ |
| Guest                     | `progress-guest`: invite to create an account; no request is sent | redirects to `/progress` |
| New account, nothing done | `progress-empty`                                                  | `exams-empty`            |
| Has activity              | `progress`; zeros are real zeros                                  | list                     |
| Offline or a failed load  | `progress-error` with "Try again"; never zeros                    | `exams-error`            |

Stale saved data: nothing from this epic is kept on the device; each visit reads again.

## An ended or unresolved sign-in

`/progress` and `/progress/exams` decide in this order: auth resolving -> the loading frame; `sessionExpired` -> the
existing banner over `progress-expired` or `exams-expired`; guest -> `progress-guest` (`/progress/exams` redirects to
`/progress`). `RegisteredOnlyRoute` is not reused: it treats an ended sign-in as a guest.

## Impact

- `ProgressPage`, `ProgressSummaryCard` and `useProgressSummary` are replaced. The foundation-section and radical
  counts leave this page; they stay on their own pages.
- `ReviewLog` is read by the speaking nudge and by nothing that writes it, so the nudge sees no card study. It reads
  study activity instead. The table stays.
- `today-back` appears after 3 days with no study activity, not only no card ratings.
- Its "See everything waiting" moves from `/progress`, which now shows nothing waiting, to the due-word review
  (`/session?type=word&filter=due`) until epic 57. The "Review session" link on the old Progress page is removed.
- Rename callers: `packages/shared-types`, `todayScreen.ts`, the Today tests, `apps/frontend/e2e/screens.e2e.mjs`.
- `countReviewLogsBetween` and `SrsReadingActivityReader` are removed once the nudge reads study activity.

## Stubs

| Stub                            | Why                                                                    | Unblocked by                             |
| ------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------- |
| "Hear and Say not counted yet"  | no screen rates listening, and judging speech needs a person           | epic 56 (roadmap "Carried from epic 53") |
| No "See results" on a past exam | only level, part and score are stored; the results screen is epic 55's | epic 55                                  |

## Stories

| #    | Story                                         | Status    | Commit |
| ---- | --------------------------------------------- | --------- | ------ |
| 53-1 | [Study activity](story-53-1-activity.md)      | completed | —      |
| 53-2 | [Progress numbers](story-53-2-summary.md)     | completed | —      |
| 53-3 | [Progress screen](story-53-3-screen.md)       | completed | —      |
| 53-4 | [Past exams and quizzes](story-53-4-exams.md) | completed | —      |
| 53-5 | [Screen check](story-53-5-screen-check.md)    | completed | —      |

## Acceptance criteria

- [ ] After one daily session on a new account, Read and "This week" are above zero (walk on a real backend).
- [ ] A day with only a mock exam, a quiz, a sandhi drill or listening practice counts as a study day, and
      `today-back` does not appear after it.
- [ ] Tests: a study action just before and just after Monday 00:00 local falls in different weeks; "reviews" counts
      ratings only; a word tagged at two levels is counted once.
- [ ] No number is shown when its source failed to load.
- [ ] The screens match their frames: `EPIC=53` `e2e:screens` green, and each screenshot laid over its frame.

No criterion needs a person to judge sound or speech.

## Decisions

- **Four skills, stub what needs a person (2026-12-29)** — owner: show Hear, Say, Read and Write; Say is a stub.
- **Hear is a stub too; Write counts the writing list; "See everything waiting" opens the due review (2026-12-29)** —
  owner, after the plan audit.
- **Counted = right at least once (2026-12-29)** — owner.
- **Any study action counts (2026-12-29)** — owner; "reviews" counts card ratings only; the week starts Monday.
- **Past exams list scores only (2026-12-29)** — owner.
- **Level 1 is fixed** until epic 55 adds the HSK goal; the frame draws "HSK 1".
- **Sandhi drill pass mark is 0.7 (2026-12-29)** — owner, after the wireframe audit: the drill screen says 70%, so a
  drill saved with score/total is `passed` at 70% or more. Replaces the 0.6 chosen at build time.
- **Loading a passage is not study (2026-12-29)** — owner, after the wireframe audit: `reader_tokens_opened` is not on
  the study-activity list, because the daily run loads a passage before the learner reads it. Reading counts through
  an opened word (`pinyin_reveal_logged`) and the reading session.

## Design note

Spine `Box`, `Button`, `Alert`, `Skeleton`; no new component. Frames to approve with this plan, beyond the three the
roadmap drew: `progress-guest`, `progress-loading`, `progress-error`, `progress-expired`, `exams-empty`,
`exams-loading`, `exams-error`, `exams-expired`, and three changes: the Hear/Say and writing-list wording on
`progress`, quiz rows with "Take a quiz" on `exams`, and the target of "See everything waiting" on `today-back`.
