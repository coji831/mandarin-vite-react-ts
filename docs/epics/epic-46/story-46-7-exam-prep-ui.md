---
purpose: "Story 46-7 - HSK exam-prep surface (epic 46 AC3)"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-7: Exam-prep mode UI: part picker, timed mock, results (FE)

**Status:** completed

## Requirement

**As a** learner, **I want** to pick a part, take a timed mock and see results and a prediction, **so that** I can rehearse the exam.

Archetypes per A37: `list` (part picker), `detail` (timed mock, chrome-recessed, timer in top bar), `reports` (results). Pages register in `.github/page-inventory.json`. Dense contract: `uiux-fundamentals.md` #10 (`tabular-nums`, status via roles, row-height tokens). Needs 46-4 to 46-6.

### Acceptance criteria

- [x] Part picker lists only parts with authored items; each part is repeatable independently. Verify: component test.
- [x] Timed mock shows a countdown, autosubmits at zero, supports keyboard answers. Verify: component test with fake timers.
- [x] Results show score, prediction band and history for users; guests see the session-local score with a sign-in prompt for saving. Verify: component test.
- [x] States covered: default, focus-visible, disabled, loading, empty, error, offline (submit disabled, answers kept). Verify: Storybook stories plus e2e smoke.
- [x] Page entries in `page-inventory.json` pass `check:page-inventory`. Verify: the check.

### Rules

- Spine components imported at the call site, tokens only; a spine gap is a scope question.
- Design note section in the README is updated by this story before build.

## Verification

| Command                                                                                                | Result                                                                  |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `npx vitest run src/features/exam-prep src/pages/learn/exam-prep src/shared/components/CountdownTimer` | 10 files, 64 tests passed                                               |
| `npx vitest run src/features/quiz src/pages/practices` (quiz unchanged)                                | 23 files, 169 tests passed, no quiz test edited                         |
| `npm run test:full --workspace=@mandarin/frontend`                                                     | 281 files, 2189 tests passed                                            |
| `node e2e/exam-prep.e2e.mjs` (apps/frontend)                                                           | picker to mock to results as a guest, and autosubmit at zero: both pass |
| `npm run check:page-inventory`                                                                         | pass, 31 entries (29 conform, 2 diverge, 0 failed)                      |
| `npm run check:registry-stories`                                                                       | all 43 shared components pass                                           |
| `npm run design-audit:foundation`                                                                      | pass, 0 page-anatomy findings                                           |
| `npm run format:check` (gate 1)                                                                        | pass                                                                    |
| `npm run lint` (gate 2)                                                                                | 0 errors, 32 warnings (same 32 before the change)                       |
| `npm run lint:css --workspace=@mandarin/frontend` (gate 3)                                             | 0 errors, 6 warnings (no CSS added)                                     |
| `npm run build` (gate 4)                                                                               | pass                                                                    |
| `npm test` (gate 5)                                                                                    | all projects passed                                                     |
| `npm run check:commit-message` (gate 21)                                                               | run after the commit, see the commit                                    |

## Decisions

- Timer: the quiz `Timer` was generalised, not duplicated. `CountdownTimer` (`shared/components/CountdownTimer`) takes `seconds` and returns M:SS plus a state word at under 30s, under 10s and at zero; it holds no clock. The quiz `Timer` now reads its store and renders `CountdownTimer` with its own class hooks, so its output and every quiz test are unchanged. Registry entry and stories added.
- Level: no per-learner HSK level source exists yet, so the picker starts mocks at HSK 1 (`EXAM_PICKER_LEVEL`). Authored parts are the backend `EXAM_PARTS` (listening, reading); a 404 on start is the empty state.
- Session state: the mock, answers, deadline, score and a guest's session attempts live in a Zustand store (`features/exam-prep/stores`), in memory only. The countdown is derived from the stored deadline, so a throttled tab catches up.
- The LLM summary route (46-8) is not consumed here: the acceptance criteria name score, band and history.

## Status

- Completed: three pages under `/learn/exam-prep` (picker `list`, `/mock` `detail` Focus, `/results` `reports`), registered in `page-inventory.json` and `pageChrome.ts`. The mock autosubmits once at zero, announces time-up in a polite live region, keeps answers offline and disables Submit with the reason in text. Results show a Progress headline with a text band Badge, a per-part prediction and, for a signed-in learner, a DataTable of history; a guest sees the session score and an info Alert with Sign in, and no history.
- Not done / limitations: HSK 1 only (see Decisions); no nav entry points at `/learn/exam-prep` yet; the 46-8 summary is not shown.
