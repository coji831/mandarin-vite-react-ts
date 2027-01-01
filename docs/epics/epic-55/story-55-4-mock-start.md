# Story 55-4: Mock start, submit and exam item topic (backend)

**Status:** completed

## Requirement

**As a** learner taking a mock exam, **I want** one mock of 40 questions on one 20-minute clock, **so that** it matches the real test.

### Acceptance criteria

- [x] `POST /v1/exam-prep/mocks/start` for a level returns the whole mock: 40 items (20 listening, then 20 reading) and
      `timeLimitSeconds: 1200` for both parts together (verify: `ExamMockService.test.ts`, `mock-assembly.test.ts`,
      `exam-prep-nest.controller.test.ts`).
- [x] When either part's pool for a level holds fewer than 20 authored items, start returns an error and does not shorten
      the mock (verify: `ExamMockService.test.ts` pool-one-short and listening-short cases).
- [x] `ExamItemRecord` carries a nullable `topic`; the additive migration leaves every existing row `null` (verify:
      `tests/integration/exam-item-topic.test.ts`).
- [x] `POST /v1/exam-prep/mocks/submit` scores all 40 answers together and returns the per-part split `parts`
      (listening x of 20, reading y of 20) (verify: `ExamMockService.test.ts`, `mock-scoring.test.ts`,
      `exam-prep-nest.controller.test.ts`).

### Rules

- Owner decision (epic 55, binding): one mock is 40 questions, 20 listening and 20 reading, on one clock of 1200 seconds
  (20 minutes). The earlier "one part of 20 items per start" wording and the per-part 1200-second limit are superseded.
- The pool guard requires at least 20 authored items per part per level. A short part refuses the whole mock.
- The pass mark stays at 60 (`PREDICTION_PASS_THRESHOLD`).
- `timeLimitSource` is `mock_contract`. `SECONDS_PER_ITEM_DEFAULT` is removed.
- The pool is read from `prisma.word` through `ExamItemRepository`; the `topic` column is on `Word`.

### Contract as shipped

- **Start** `POST /v1/exam-prep/mocks/start` takes `{ level, seed? }`. The `part` field is removed; a `part` sent by an
  old client is ignored. Response `data`: `mockId`, `level`, `seed`, `levelLabel`, `timeLimitSeconds: 1200`,
  `timeLimitSource`, and `items` (40 items, each with `itemId`, `part`, `prompt`, `options`; no answer key).
- **Submit** `POST /v1/exam-prep/mocks/submit` takes `{ level, seed, answers }` and scores the whole mock. Response
  `data`: `mockId`, `level`, `seed`, `total: 40`, `correct`, `unanswered`, `scaledScore`, `parts` (listening and reading,
  each `correct` of `total: 20`), `results` (each with `part`), and `persistence`.
- **Summaries** `POST /v1/exam-prep/summaries` takes `{ level, seed, answers }` and summarises the whole mock; the
  deterministic and LLM summaries read the per-part split.
- Item ids are part-qualified (`listening:<word id>`, `reading:<word id>`). One authored word may serve as both a
  listening and a reading item in the same mock, and answers key on `itemId`, so the two must not collide.
- Persistence: a registered user's submit writes one attempt row per part (`listening` and `reading`, each out of 20),
  so history and per-part predictions keep their shape.

## Verification

| Command                                                                                    | Result                                                                                                      |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `npm run env:doctor`                                                                       | DATABASE_URL and TEST_DATABASE_URL both LOCAL (localhost:5434, `app` and `app_test`)                        |
| `npx tsc --noEmit` (in `apps/backend`)                                                     | clean                                                                                                       |
| `npx vitest run src/modules/exam-prep src/prompts src/nest src/shared` (in `apps/backend`) | 60 files, 466 tests passed                                                                                  |
| `npm run test:integration` (in `apps/backend`, local `app_test`)                           | 74 files, 597 tests passed                                                                                  |
| `npm run format:check`                                                                     | all matched files formatted                                                                                 |
| `npm run lint`                                                                             | 0 errors (33 pre-existing warnings, none in touched files)                                                  |
| `npm run lint:css --workspace=@mandarin/frontend`                                          | 0 errors (6 pre-existing warnings)                                                                          |
| `npm run build`                                                                            | exit 0                                                                                                      |
| `npm run test:full`                                                                        | frontend 379 files / 3880 tests, backend 350 files / 2738 tests, shared-utils 1 file / 16 tests: all passed |
| `npm run check`                                                                            | 14 of 14 gates pass                                                                                         |
| `npm run story:check`                                                                      | 74 files, 597 tests passed; all passed                                                                      |

## Status

- Landed: the whole mock (40 items, 1200 seconds) on start, the 40-answer scored submit with the per-part split, the
  per-part pool guard, part-qualified item ids, one persisted attempt per part, the summary prompt and deterministic
  summary on the split, the OpenAPI contract, and the tests.
- Not done / limitations:
  - The frontend exam flow (`apps/frontend/src/features/exam-prep`) still sends `part` and expects 20 items per start.
    It now receives 40 items and submits only its own answers, so it must be updated to the whole-mock contract before a
    user-facing mock works. Owner said no frontend component changes in this story.
  - The topic backfill source is open (content owner; gates S13 tags only).
