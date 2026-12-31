# Story 55-5: Mock history, predictions and summaries (backend)

**Status:** planned

## Requirement

**As a** learner, **I want** to open a past mock exam and see its results again, **so that** I can review it (53 carry-in:
"See results" on a past exam).

### Acceptance criteria

- [ ] A past attempt returned by `GET /v1/exam-prep/attempts` carries what the results screen needs: score per part and
      the misses (verify: attempts test).
- [ ] `GET /v1/exam-prep/predictions` and `GET /v1/exam-prep/summaries` return the pass band with
      `PREDICTION_PASS_THRESHOLD` (60) (verify: score-prediction tests).
- [ ] A guest gets no history from the server; the guest path is documented in the response, not invented (verify: HTTP test).

### Rules

- All three routes exist in `ROUTE_PATTERNS` (`examPrepAttempts`, `examPrepPredictions`, `examPrepSummaries`); no new path.
- Attempts are read through `ExamAttemptRepository` (Prisma `examAttempt`); nothing is read from `content/`.

## Verification

| Command                            | Result                                 |
| ---------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/backend`) | <pass, or the key line of the failure> |
| `npm run check`                    | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
