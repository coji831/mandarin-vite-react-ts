# Story 55-4: Mock start, submit and exam item topic (backend)

**Status:** planned

## Requirement

**As a** learner taking a mock exam, **I want** a 40-question mock that lasts 20 minutes, **so that** it matches the
real test.

### Acceptance criteria

- [ ] `POST /v1/exam-prep/mocks/start` for a level returns 40 items and `timeLimitSeconds: 1200` (verify: mock assembly
      test in `apps/backend/src/modules/exam-prep/services/__tests__`).
- [ ] When the pool for a level or part is too small, start returns an error and does not shorten the mock (verify: test
      with a pool one short).
- [ ] `ExamItemRecord` carries a nullable `topic`; the additive migration leaves every existing row `null` (verify:
      `npm run db:local` and the migration test).
- [ ] `POST /v1/exam-prep/mocks/submit` scores the 40 answers (verify: submit test).

### Rules

- Owner decision: 40 questions, 1200 seconds, pool guard enforces 40 per level and part. The frame shows 20 listening and
  20 reading; the reading of "per part" is an open item in the epic README (owner, gates this story).
- `SECONDS_PER_ITEM_DEFAULT` (60, in `apps/backend/src/modules/exam-prep/types/index.ts`) is not used for this mock.
- The pool is read from `prisma.word` through `ExamItemRepository`; the `topic` column goes on that table.

## Verification

| Command                                        | Result                                 |
| ---------------------------------------------- | -------------------------------------- |
| `npm run db:local` and `npm run env:doctor`    | <names the database; migration result> |
| `npm run test:integration` (in `apps/backend`) | <pass, or the key line of the failure> |
| `npm run check`                                | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
