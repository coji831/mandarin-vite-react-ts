# Story 55-12: Mock intro, question and leave confirm (frontend)

**Status:** planned

## Requirement

**As a** learner taking a mock exam, **I want** a clear intro, one question at a time, and a confirm before I leave,
**so that** I do not lose my answers by mistake.

The mock does not lock or unlock anything (BM-5).

### Acceptance criteria

- [ ] `test-intro` shows "40 questions, about 20 minutes", "Optional. It does not lock or unlock anything." and "Begin"
      (verify: screen check).
- [ ] `test-question` shows the countdown in the temporary local timer placement and "Can't listen now" (verify: component test).
- [ ] `test-leave` opens as a dialog with the spine `Modal` role; "Keep going" returns to the question; "Leave" leaves
      (verify: component test, role check).
- [ ] The timer counts from `timeLimitSeconds` returned by S4 (1200), not from a per-item default (verify: component test).

### Screens

| Screen        | Frame           | Controls (variant · text → target)                                                                    | States                             | Value sources                         |
| ------------- | --------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------- |
| test-intro    | `test-intro`    | button · "Begin" → `test-question`; button · "Not now" → `hsk`; button · "Close"                      | default, loading, error            | `POST /v1/exam-prep/mocks/start` (S4) |
| test-question | `test-question` | radio options · answer; button · "Can't listen now"; button · "Next"; button · "Close" → `test-leave` | question, timer running, timer out | items and `timeLimitSeconds` from S4  |
| test-leave    | `test-leave`    | dialog (spine `Modal`) · "Keep going" → `test-question`; "Leave" → `hsk`                              | open                               | answers held in the mock session      |

Rows that do not apply: `test-leave` has no timer.

### Rules

- Owner decision: timer placement is temporary and local (Focus-only region); a spine issue is logged to switch later.
- Leaving with answers discards them; the confirm copy says so.
- Pass mark text: none on these screens ("(to confirm)" dropped).

## Verification

| Command                                                               | Result                                 |
| --------------------------------------------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | <pass, or the key line of the failure> |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | <pass, or the key line of the failure> |
| `npm run check`                                                       | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
