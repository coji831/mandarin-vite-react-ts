# Story 56-3: Progress counts Hear and Say (backend)

**Status:** planned

## Requirement

**As a** signed-in learner, **I want** Progress to know how many words I have heard and said, **so that** speaking
counts.

Today `ProgressSummaryService.ts` returns `hear: null, say: null`. Depends on 56-2.

### Acceptance criteria

- [ ] `words.hear` and `words.say` count the learner's records with that time set, within `wordIds(level)`, the same
      level set as Read (verify: service, HTTP and integration tests).
- [ ] Only the asked level counts, and another learner's records do not.
- [ ] A learner with only "heard" records has `hasActivity` true.

### Rules

- `ProgressSummaryRepository` and `ProgressSummaryService`; `packages/shared-types/src/progress.ts` makes `hear` and
  `say` numbers; frontend fixtures holding `null` are updated.
- Guests have no per-word records.

## Verification

| Command                                        | Result  |
| ---------------------------------------------- | ------- |
| `npm run test:full`                            | not run |
| `npm run test:integration` (in `apps/backend`) | not run |

## Status

- Commits: none yet
- Not done / limitations: none yet
