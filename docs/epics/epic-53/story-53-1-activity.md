---
purpose: "Story 53-1: study activity"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-1: Study activity

**Status:** completed

## Requirement

**As a** learner, **I want** everything I study to count, **so that** my week and my welcome-back screen are true.

### Acceptance criteria

- [ ] One reader answers: the study actions of a learner between two times, and the latest one.
- [ ] `PUT /v1/preferences/first-run` with `toneCheck`, `skipped: false` records `listening_practice_completed`.
- [ ] A sandhi drill result is stored with its score, completed, and records `quiz_completed`.
- [ ] `today-back` and the speaking nudge use this reader.

### Rules

- Sources: `ActivityEvent` types `review_rating`, `quiz_completed`, `speaking_session_logged`, `reader_tokens_opened`, `pinyin_reveal_logged`, `listening_practice_completed`; `ExamAttempt.completedAt`; `ReadingSession.lastAccessedAt` and `completedAt`.
- A reading session keeps only its latest time per passage, so an earlier day of the same passage counts only through its events.
- The sandhi drill posts `quizType: "sandhi-drill"` with `score` and `total` to `POST /v1/quiz/attempts`, which ignores them today. The server completes the attempt when both are present: `total` 1..100, `score` 0..`total`, else 400.
- The reader lives in `modules/progress` (README, seam contracts).
- A guest records nothing. A new write route joins the admin study-write refusal list (`admin-study-write-refusal.test.ts`).
- Test on a real database, not only with fakes.

## Verification

| Command                                                                 | Result                                                                  |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `npm run check` (13 gates)                                              | 13 pass                                                                 |
| `apps/backend`: `tsc --noEmit`                                          | clean                                                                   |
| `apps/backend`: `vitest run`                                            | 375 files, 3803 tests pass                                              |
| `apps/backend`: `test:integration`, disposable `pinyinpal_test`, seeded | 67 files, 563 tests pass                                                |
| `apps/frontend`: `tsc`                                                  | clean                                                                   |
| `apps/frontend`: `vitest run src/features/today`                        | 26 failed, 31 passed, same as untouched HEAD (pre-existing, see Status) |
| eslint on changed backend and frontend files                            | clean                                                                   |
| prettier `--check` on changed files                                     | clean                                                                   |

## Status

- Completed. Landed: `modules/progress` study-activity reader (events, mock exams, reading sessions); the sixth study
  event `listening_practice_completed`; `toneCheck` saves record it; a sandhi drill with score and total is saved as a
  completed attempt and records `quiz_completed` (pass mark 0.6, owner decision); `daysSinceLastActivity` replaces
  `daysSinceLastReview` and reads the reader; the speaking guardrail reads the reader; `SrsReadingActivityReader` and
  `countReviewLogsBetween` are removed.
- Deviation: the README seam names the review barrel as a reader source. `review_rating` events already live in
  ActivityEvent, so no review read was needed and none was added.
- Pre-existing red: `features/today` has 26 failing tests on untouched HEAD (copy and loading-state mismatches). They
  are not in known-failures and are not in 53-1's scope; the same count holds with this change.
- Commits: —
