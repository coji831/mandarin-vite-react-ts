# Story 56-3: Progress counts Hear and Say (backend)

**Status:** completed

## Requirement

**As a** signed-in learner, **I want** Progress to know how many words I have heard and said, **so that** speaking
counts.

Today `ProgressSummaryService.ts` returns `hear: null, say: null`. Depends on 56-2.

### Acceptance criteria

- [x] `words.hear` and `words.say` count the learner's records with that time set, within `wordIds(level)`, the same
      level set as Read (verify: service, HTTP and integration tests).
- [x] Only the asked level counts, and another learner's records do not.
- [x] A learner with only "heard" records has `hasActivity` true.

### Rules

- `ProgressSummaryRepository` and `ProgressSummaryService`; `packages/shared-types/src/progress.ts` makes `hear` and
  `say` numbers; frontend fixtures holding `null` are updated.
- Guests have no per-word records.

## Verification

| Command                                           | Result                                                   |
| ------------------------------------------------- | -------------------------------------------------------- |
| `npm run env:doctor`                              | DATABASE_URL and TEST_DATABASE_URL both LOCAL            |
| `npm run story:check`                             | passed (lint, typecheck, full tests, integration)        |
| `npm run test:full`                               | backend 3951, frontend 2835, srs-core 16 passed          |
| `npm run test:integration` (in `apps/backend`)    | 77 files, 623 tests passed                               |
| `npm test --workspace=@mandarin/shared-constants` | 10 files, 109 tests passed                               |
| `npm run format:check`, `lint`, `build`, `check`  | passed (lint and CSS lint: warnings only, 0 errors)      |
| `npm run lint:css`, backend `typecheck`           | passed                                                   |
| `npm run check:module-boundaries`                 | passed                                                   |
| `npm run smoke`                                   | passed (cold and warm)                                   |
| `npm run e2e:screens`                             | not run: no screen changed; `progress` lines are in 56-8 |

## Status

- Commits: one story commit
- Landed: `words.hear` and `words.say` in `GET /v1/progress/summary` count the learner's records within the asked
  level; a heard or said record alone sets `hasActivity`; shared types, OpenAPI and frontend fixtures carry numbers.
- Not done / limitations: Progress still reads "Hear and Say not counted yet" until 56-8. `hasActivity` is level-scoped
  like Read: records only for words outside the asked level do not set it.
