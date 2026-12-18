---
purpose: "Story 35-4 — QuizAttemptAnswer failedItemType/failedItemId columns and quiz_failure review seeding"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-4: Quiz-Failure → Review Wiring

**Status:** completed

## Requirement

**As a** backend engineer, **I want** a failed quiz answer to persist `failedItemType`/`failedItemId`
and seed a review item with source `quiz_failure`, **so that** quiz misses re-enter review.

`QuizAttemptAnswer` carries only `pinyinInput`/`selectedTone`/`correctPinyin`/`correctTone`/`category`
today (D8).

### Acceptance criteria

- [x] Additive migration `20261219091000_add_quiz_answer_failed_item`: `QuizAttemptAnswer.failedItemType
String?`, `failedItemId String?`, with `schema.prisma` updated in the same commit. _Verify:
      static migration assertion test; `npx prisma validate`._
- [x] `QuizService.submitAnswer` accepts optional `failedItemType`/`failedItemId`, validates against
      `SRS_ITEM_TYPES` (invalid → 400 `VALIDATION_ERROR`) and persists them. _Verify: unit tests._
- [x] When `correct === false` and both fields are present: after the answer write,
      `recordRating(userId, { itemType, itemId, rating: "again", source: "quiz_failure" })`;
      `recordRating` accepts source `"quiz_failure"`. _Verify: integration test (failed answer creates
      a due review item carrying the fields, AC7 part 2)._
- [x] Legacy payloads (fields absent) behave unchanged; a correct answer with fields stores the
      columns only and creates no review item. _Verify: unit tests._
- [x] FE `quizService.submitAnswer` passes the hints when the question carries them. _Verify: FE
      tests._

### Rules

- `ReviewLog` stays unwritten (legacy); `SrsCardState` remains the live SRS table.
- Validation is against the closed `SRS_ITEM_TYPES`; unknown item type → 400 `VALIDATION_ERROR`.
- Additive migration only; `prisma migrate deploy` — never `prisma migrate reset`.

## Verification

| Command                                                                                                                          | Result                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                | pass (exit 0)                                                                                                     |
| `npm test` (changed)                                                                                                             | pass — backend 11 files / 220 tests; shared-constants 73; shared-utils 82                                         |
| `cd apps/backend && npx prisma validate`                                                                                         | pass — schema valid                                                                                               |
| `npm run format:check:changed`                                                                                                   | pass (exit 0)                                                                                                     |
| Targeted unit tests (quiz failure-review, QuizService, format-encoding, quiz controller, migration, ReviewService/Repository)    | pass — 7 files / 180 tests                                                                                        |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/nest/quiz-progression-parity.test.ts` | pass — 1 file / 45 tests (includes quiz-failure → review tests)                                                   |
| `npm run lint` / `npm run build` / `npm run check:module-boundaries`                                                             | pass (exit 0)                                                                                                     |
| `cd apps/backend && npx prisma migrate deploy` (dev DB)                                                                          | applied `20261219091000_add_quiz_answer_failed_item` (additive only)                                              |
| `cd apps/frontend && npx vitest run --project='!storybook' src/features/quiz` (FE amend)                                         | pass — 18 files / 116 tests (hint pass-through, omission, store threading, item-type parity)                      |
| `npm test` (changed, FE amend)                                                                                                   | pass — frontend 19 files / 125 tests; shared-constants 9 / 73; shared-utils 3 / 82; backend no changed test files |
| `npm run lint` (FE amend)                                                                                                        | pass — 0 errors (30 pre-existing frontend warnings)                                                               |
| `npm run build` (FE amend)                                                                                                       | pass — all workspaces build                                                                                       |
| `npm run format:check:changed` (FE amend)                                                                                        | pass — 10 changed files formatted                                                                                 |

## Status

- Commits: `feat(story-35-4): wire quiz failures into review with failed item fields` (backend/shared + frontend halves in one commit).
- Landed (backend/shared): additive `QuizAttemptAnswer.failedItemType`/`failedItemId` migration + schema; `QuizService.submitAnswer` boundary/service validation against `SRS_ITEM_TYPES` (all-or-neither, 400 `VALIDATION_ERROR`), hint persistence, and failed-answer `recordRating(..., { rating: "again", source: "quiz_failure" })` (owner resolved from the attempt, fail-soft); `QuizModule` injects `ReviewService`; `ReviewService` accepts source `quiz_failure` and `ReviewRepository` writes `source` on the update path as well; OpenAPI answer request schema documents the optional hints + 400 envelope; unit, migration-shape and integration tests.
- Landed (frontend, AC5): `QuizQuestion`/`ApiQuestion` carry optional `failedItemType`/`failedItemId` (`QuizFailedItemType` closed union + `QUIZ_FAILED_ITEM_TYPES` parity-tested against `SRS_ITEM_TYPES`); `quizService.submitAnswer` (`SubmitAnswerPayload`) forwards the hints all-or-neither only when valid and omits them otherwise (legacy body unchanged); `quizSessionStore.submitAnswer` — the only call site — threads the current question's hints; FE unit tests cover pass-through, omission/partial/invalid, type parity and store threading.
- Not done / limitations: quiz-failure wiring only; the comprehension typed question lands in 35-11.
