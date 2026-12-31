# Story 55-16: Carry-ins from 51 (frontend)

**Status:** planned

## Requirement

**As a** learner on the daily session, **I want** the HSK shortcuts and the session Close to go to the new pages, **so
that** I am not sent to the old ones (51 carry-ins).

### Acceptance criteria

- [ ] `today-hsk` shortcuts point at the new pages (`hsk`, `write`, `test-intro`, `hsk-grammar`) and not at the old
      exam-prep page (verify: screen check).
- [ ] Close on `session-new` goes to `hsk-resume`, not to everyday Today (verify: component test).
- [ ] The `session-write` step writes from the same list as S1 and Check waits for stroke data or self-grade, as S7
      allows (verify: component test).

### Rules

- Route constants come from `paths.ts`; the old `ExamPrepPage` route is removed in S8, not here.
- Session step kinds stay as epic 51 defined them; no new step kind.

## Verification

| Command                                                               | Result                                 |
| --------------------------------------------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | <pass, or the key line of the failure> |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | <pass, or the key line of the failure> |
| `npm run check`                                                       | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
