---
purpose: "Story 53-1: study activity"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-1: Study activity

**Status:** planned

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

| Command | Result |
| ------- | ------ |

## Status

- Commits: —
