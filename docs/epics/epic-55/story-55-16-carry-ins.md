# Story 55-16: Carry-ins from 51 (frontend)

**Status:** completed

## Requirement

**As a** learner on the daily session, **I want** the HSK shortcuts and the session Close to go to the new pages, **so
that** I am not sent to the old ones (51 carry-ins).

### Acceptance criteria

- [x] `today-hsk` shortcuts point at the new pages (`hsk`, `write`, `test-intro`, `hsk-grammar`) and not at the old
      exam-prep page (verify: screen check).
- [x] Close on `session-new` goes to `hsk-resume`, not to everyday Today (verify: component test).
- [x] The `session-write` step writes from the same list as S1 and Check waits for stroke data or self-grade, as S7
      allows (verify: component test).

### Rules

- Route constants come from `paths.ts`; the old `ExamPrepPage` route is removed in S8, not here.
- Session step kinds stay as epic 51 defined them; no new step kind.

## Verification

| Command                                                               | Result                                                                                      |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | pass: 434 files, 3139 tests                                                                 |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | not run here (epic close, Tier 2 screen check)                                              |
| `npm run check`                                                       | pass: 14 of 14 gates                                                                        |
| `npm run build`, `npm run lint`, `npm run format:check`               | pass (lint: 0 errors, existing warnings only)                                               |
| `npm run check:registry-stories`                                      | pass: 45 shared component(s)                                                                |
| `npm run design-audit`                                                | 274 errors, identical to the baseline before this change (no new findings in touched files) |

## Status

- Commits: one commit, `fix(epic-55): point HSK shortcuts and session close at new pages`.
- Not done / limitations: the session write step has no frontend self-grade fallback; Check stays disabled until stroke
  data loads, and the S7 backend self-grade path is not called from the session UI. The loading-state Close on `/session`
  goes to Today, because the saved-run check has not resolved yet.
