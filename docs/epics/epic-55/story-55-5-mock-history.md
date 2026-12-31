# Story 55-5: Mock history, predictions and summaries (backend)

**Status:** completed

## Requirement

**As a** learner, **I want** to open a past mock exam and see its results again, **so that** I can review it (53 carry-in:
"See results" on a past exam).

### Acceptance criteria

- [x] A past attempt returned by `GET /v1/exam-prep/attempts` carries what the results screen needs: score per part and
      the misses (verify: attempts test).
- [ ] `GET /v1/exam-prep/predictions` and `GET /v1/exam-prep/summaries` return the pass band with
      `PREDICTION_PASS_THRESHOLD` (60) (verify: score-prediction tests). Partly met: both routes are `POST` in code and
      the frontend; the pass band is in the predictions band (60) and the summary text (60 in the prompt). See limitations.
- [x] A guest gets no history from the server; the guest path is documented in the response, not invented (verify: HTTP test).

### Rules

- The three routes exist in `ROUTE_PATTERNS` (`examPrepAttempts`, `examPrepPredictions`, `examPrepSummaries`). One path
  is added for the 53 carry-in: `examPrepAttempt` (`/v1/exam-prep/attempts/:sittingId`), the per-sitting detail.
- Attempts are read through `ExamAttemptRepository` (Prisma `examAttempt`); nothing is read from `content/`.

## Verification

| Command                                                                                         | Result                                                                                                     |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npx prisma migrate dev --create-only` (local dev DB), `db:test:migrate`                        | Migration `story_55_5_add_exam_attempt_sitting` (nullable columns, one index); applied to local `app_test` |
| `npm run test:integration -- tests/integration/exam-attempt-sitting.test.ts` (local `app_test`) | 4 passed                                                                                                   |
| `npm run typecheck` (in `apps/backend`)                                                         | clean                                                                                                      |
| `npm run test:full`                                                                             | 380 backend files, 3897 tests; shared 350 files, 2738 tests; frontend 16 tests: all pass                   |
| `npm run check`                                                                                 | 14 of 14 gates pass                                                                                        |
| `npm run format:check`                                                                          | All matched files use Prettier code style                                                                  |
| `npm run lint`                                                                                  | 0 errors; warnings are pre-existing and all in frontend                                                    |
| `npm run build`                                                                                 | exit 0                                                                                                     |

## Status

- Commits: Sitting-based history and per-sitting detail for past mock exams: part rows share a sitting id and
  completion time, store their misses (topic and both answers), `GET /attempts` pages whole sittings with a cursor and
  keeps the flat rows, `GET /attempts/:sittingId` reads one past exam, and the OpenAPI contract and tests cover them.
- Not done / limitations:
  - `GET /v1/exam-prep/predictions` and `GET /v1/exam-prep/summaries` are `POST` in code, the OpenAPI contract, and the
    frontend. The AC text says `GET`. Left as `POST` (changing the method breaks the frontend); the owner should confirm
    the AC wording.
  - The summary response has no pass-band field; the 60 threshold appears in the summary prompt and the text only.
  - `GET /attempts` keeps the flat `data` rows for the current frontend (`useExamResults`) and adds `sittings` and
    `nextCursor`. The frontend does not read the sittings yet; the results screen and "misses by topic" (S13) move to them.
  - Legacy rows written before 55-5 read as incomplete sittings with `misses: null` and `passed: null`.
