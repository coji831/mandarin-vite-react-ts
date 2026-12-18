---
purpose: "Story 35-4 — QuizAttemptAnswer failedItemType/failedItemId columns and quiz_failure review seeding"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-4: Quiz-Failure → Review Wiring

**Status:** planned

## Requirement

**As a** backend engineer, **I want** a failed quiz answer to persist `failedItemType`/`failedItemId`
and seed a review item with source `quiz_failure`, **so that** quiz misses re-enter review.

`QuizAttemptAnswer` carries only `pinyinInput`/`selectedTone`/`correctPinyin`/`correctTone`/`category`
today (D8).

### Acceptance criteria

- [ ] Additive migration `20261219091000_add_quiz_answer_failed_item`: `QuizAttemptAnswer.failedItemType
String?`, `failedItemId String?`, with `schema.prisma` updated in the same commit. _Verify:
      static migration assertion test; `npx prisma validate`._
- [ ] `QuizService.submitAnswer` accepts optional `failedItemType`/`failedItemId`, validates against
      `SRS_ITEM_TYPES` (invalid → 400 `VALIDATION_ERROR`) and persists them. _Verify: unit tests._
- [ ] When `correct === false` and both fields are present: after the answer write,
      `recordRating(userId, { itemType, itemId, rating: "again", source: "quiz_failure" })`;
      `recordRating` accepts source `"quiz_failure"`. _Verify: integration test (failed answer creates
      a due review item carrying the fields, AC7 part 2)._
- [ ] Legacy payloads (fields absent) behave unchanged; a correct answer with fields stores the
      columns only and creates no review item. _Verify: unit tests._
- [ ] FE `quizService.submitAnswer` passes the hints when the question carries them. _Verify: FE
      tests._

### Rules

- `ReviewLog` stays unwritten (legacy); `SrsCardState` remains the live SRS table.
- Validation is against the closed `SRS_ITEM_TYPES`; unknown item type → 400 `VALIDATION_ERROR`.
- Additive migration only; `prisma migrate deploy` — never `prisma migrate reset`.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `cd apps/backend && npx prisma validate`          | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: quiz-failure wiring only; the comprehension typed question lands in 35-11.
