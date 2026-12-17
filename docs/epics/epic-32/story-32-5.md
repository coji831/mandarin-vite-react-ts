---
purpose: "Story 32-5 — closed-epic surface wiring via DI (account_registered, review_rating post-commit, quiz_completed, gate_passed, track_selected) + optional responseMs on review-result and quiz-complete bodies + server-time anchor + no-guest fixture"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 32-5: Closed-Epic Surface Wiring & Optional `responseMs`

**Status:** completed

## Requirement

**As a** learner, **I want** the events from the already-shipped surfaces (registration, review
rating, quiz completion, tone-gate pass, goal-router track write) recorded through the single write
path without slowing them, **so that** the OI-6 / AC4 / AC6 evidence exists from day one.

### Acceptance criteria

- [x] `ActivityModule` imported by `AuthModule`, `ReviewModule`, `QuizModule`, `ToneGateModule`,
      `GoalRouterModule`; each service receives `ActivityService` through its `useFactory`/`inject`
      (no repository import outside the activity module).
- [x] `account_registered`: `AuthService.register` records
      `{ type: "account_registered", payload: {} }` with the created user's id after
      `repository.createUser` returns. Fixture test: payload has no PII keys, `userId` is the
      created id, no guest path calls it.
- [x] `review_rating`: `ReviewService.recordRating` records after
      `await this.reviewRepository.upsert(...)` resolves — outside `$transaction`/`afterWrite` —
      with `{ itemType, itemId, rating, skillDimension?, source?, responseMs? }`. Tests: record
      call observed after the upsert resolves; no record call inside the `$transaction` callback; a
      rejecting `ActivityService` does not fail `recordRating`.
- [x] `quiz_completed`: `QuizService.completeQuizAttempt` records after
      `quizRepository.completeQuizAttempt` returns:
      `{ quizType, passed, totalScore, maxScore, accuracy, responseMs? }`. `gate_passed`:
      `ToneGateOrchestrator` pass branch only, after `markToneGatePassed` succeeds and only when
      `!isGuest && userId !== null`: `{ attemptNumber, correctPairs, totalPairs }`; a guest pass
      records zero events. `track_selected`: `GoalRouterService.decideForUser` records after
      `setTrack` resolves: `{ track, previousTrack, changed, source: "goal_router" }`.
- [x] `POST /v1/review/result` and the quiz complete body accept optional `responseMs` (non-negative
      finite; absent stays valid; invalid → 400 `VALIDATION_ERROR`); `RatingInput` and the quiz path
      carry it to the event. Existing request bodies remain valid.
- [x] Server-time anchor: no payload accepts `createdAt`/`timestamp`; inserted `createdAt` comes from
      the DB default; review/quiz events carry no client timestamp anchor.

### Rules

- Every wiring call is `activity.record(...)` fire-and-forget after the owning write resolves — never
  inside a transaction, never awaited in the response path; response bodies unchanged.
- Guests never write rows (T12): register is account-only; gate pass records only for non-guests.
- Do not change `ReviewRepository.upsert`'s transaction shape to carry the emit — placement is solved
  in `ReviewService`.
- `track_selected` is the chosen past-tense `object.action` name; `track_preference_selected` /
  `track_switch_intent` must not appear. No new route, no OpenAPI change (optional body fields only).

## Verification

| Command                                                                                                                                                     | Result                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/auth src/modules/review src/modules/quiz src/modules/tone-gate src/modules/goal-router src/modules/activity` | 41 files passed, 387 tests passed         |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                           | exit 0                                    |
| `npm run lint --workspace=@mandarin/backend`                                                                                                                | exit 0                                    |
| `npm run test:full --workspace=@mandarin/backend`                                                                                                           | 109 files passed, 1135 tests passed       |
| `npm run check:module-boundaries`                                                                                                                           | exit 0 — boundary + naming guard clean    |
| `npx prettier --check <touched files>`                                                                                                                      | all matched files use Prettier code style |

## Status

- Commits: `feat(story-32-5): wire closed-epic activity event emitters`
- Completed: all five closed-epic emitters wired through `ActivityService.record` (DI via
  `ActivityModule`), optional `responseMs` accepted on review-result and quiz-complete bodies with
  boundary validation, server-time anchor preserved (no payload timestamps), and unit/controller
  tests added for every emitter and guest/no-record path.
- Not done / limitations: taxonomy-only members (37/40/43 emitters) in 32-6; verification artifact in 32-7.
