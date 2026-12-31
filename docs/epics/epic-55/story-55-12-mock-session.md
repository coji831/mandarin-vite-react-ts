# Story 55-12: Mock intro, question and leave confirm (frontend)

**Status:** completed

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

| Command                                                               | Result                                                                                                                                                                                          |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | pass: 204 files, 1623 tests                                                                                                                                                                     |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | not run: needs the running app and the screen check at epic close (Tier 2 gate 24)                                                                                                              |
| `npm run check`                                                       | pass after fixes: the system map and the spine canary in `docs/guides/design/spine-usage.md` were regenerated and re-measured; the script-callers gate passes once the removed picker is staged |

Also run: `npm run build`, `npm run lint` (0 errors), `npm run lint:css --workspace=@mandarin/frontend`,
`npm run design-audit:foundation`, `npm run check:page-inventory`, `npm run check:registry-stories`,
`npm run check:design-parity`, `npm run format:check`. All pass.

## Status

- Commits: the mock is one 40-item set on one 1200-second clock; the intro, question and leave confirm are on
  `/test/mock` and `/test/mock/question`; the per-part start is removed from the frontend.
- Not done / limitations:
  - Results rendering is S13. `ExamResultsView` only renames its score heading to "Mock score"; per-part results and the
    misses-by-topic view are not built here.
  - "Can't listen now" switches the current listening item to its text prompt and keeps the answer open (it does not
    skip the item). Listening text fallback reveals the word, which the content owner should weigh.
  - The leave confirm uses the spine `Modal` default dialog role and takes its accessible name from the title. The spine
    `Modal` has no `role` prop, so `alertdialog` from the wireframe is not applied; the difference is recorded here.
  - Focus-return to the Close trigger is implemented locally in `ExamMockView`.
  - Spine names confirmed against the installed `@coji831/spine-react` type definitions: `Modal`, `Button`, `Progress`,
    `RadioGroup`, `Alert`, `Empty`, `Stack`, `Box`. Not confirmed against the spine MCP `suggest_component` in this run.
  - Spine issue (logged here, filed by the owner in the spine repo): "spine: add timer slot to AppTopBar". The mock
    countdown is placed in the Focus region of the question body until AppTopBar has a timer slot.
