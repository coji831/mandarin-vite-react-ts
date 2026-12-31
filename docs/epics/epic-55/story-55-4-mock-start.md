# Story 55-4: Mock start, submit and exam item topic (backend)

**Status:** completed

## Requirement

**As a** learner taking a mock exam, **I want** a mock that lasts 20 minutes, **so that** it matches the real test.

### Acceptance criteria

- [x] `POST /v1/exam-prep/mocks/start` for a level and part returns 20 items (20 listening, or 20 reading) and
      `timeLimitSeconds: 1200` (verify: `ExamMockService.test.ts` and `mock-assembly.test.ts`).
- [x] When the pool for a level or part holds fewer than 20 authored items, start returns an error and does not shorten
      the mock (verify: `ExamMockService.test.ts` pool-one-short case).
- [x] `ExamItemRecord` carries a nullable `topic`; the additive migration leaves every existing row `null` (verify:
      `tests/integration/exam-item-topic.test.ts`).
- [x] `POST /v1/exam-prep/mocks/submit` scores the answers of the assembled mock (verify: `ExamMockService.test.ts`
      submit case).

### Rules

- Owner decision (epic 55): a mock is 40 questions in total, 20 listening and 20 reading. Each start call assembles one
  part of 20 items; the pool guard requires at least 20 authored items per part per level. `timeLimitSeconds` is the
  1200-second mock contract. The earlier "40 items per start" wording is superseded.
- `SECONDS_PER_ITEM_DEFAULT` is removed; `timeLimitSource` is `mock_contract`.
- The pool is read from `prisma.word` through `ExamItemRepository`; the `topic` column is on `Word`.

## Verification

| Command                                                                 | Result                                                                                                      |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run env:doctor`                                                    | DATABASE_URL and TEST_DATABASE_URL both LOCAL (localhost:5434, `app` and `app_test`)                        |
| `prisma migrate dev --name story_55_4_add_word_topic` (local `app`)     | Migration `20261231115936_story_55_4_add_word_topic` applied: `ALTER TABLE "Word" ADD COLUMN "topic" TEXT;` |
| `prisma migrate deploy` (local `app_test`)                              | Applied, all migrations successful                                                                          |
| `npx vitest run src/modules/exam-prep` (in `apps/backend`)              | 15 files, 106 tests passed                                                                                  |
| `npm run test:integration -- tests/integration/exam-item-topic.test.ts` | 2 of 2 passed                                                                                               |
| `npm run typecheck --workspace=@mandarin/backend`                       | clean                                                                                                       |

## Status

- Commits: mock start for 20-item parts on the 1200-second contract, the pool guard, and the `Word.topic` column.
- Not done / limitations: the story AC wording "40 items per start" is superseded by the owner's 20-per-part decision
  (see Rules); the owner has not yet confirmed whether `timeLimitSeconds: 1200` covers one part or the whole 40-question
  mock. The topic backfill source is open (content owner; gates S13 tags only).
