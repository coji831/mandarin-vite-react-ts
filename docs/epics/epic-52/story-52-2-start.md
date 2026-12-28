---
purpose: "Story 52-2: start screen and skipped steps"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-2: Start screen and skipped steps

**Status:** completed

## Requirement

**As a** new learner, **I want** to say what I am learning for, or skip, **so that** Today fits me.

### Acceptance criteria

- [x] Continue saves focus and track, then opens the listening practice.
- [x] Skip records the skip, sets the standard HSK track when the account has none, and opens Today; a failed Skip
      write still opens Today.
- [x] Opened from a "choose your learning goal" link, Continue returns there.
- [x] A guest at `/start` or `/start/tone` is sent to `/`.
- [x] A failed save shows `start-savefail` and keeps the choice.

### Screens

| Screen           | Frame                                                       | Controls (variant · text → target)                                                                         | States                                | Value sources                   |
| ---------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------- |
| `start`          | title, question, one pair of choices; buttons at the bottom | choice · Everyday talk / HSK exam; secondary · Skip -> `today-nofocus`; primary · Continue -> `tone-intro` | default, pressed, loading on Continue | saved focus, else Everyday talk |
| `start-savefail` | as `start` with a notice                                    | secondary · Skip; primary · Try again                                                                      | error                                 | the failed request              |

### Rules

- The server sets the default track on the skip write; it never replaces a track the account already has.
- Opened from the Menu, the choice is preset to the saved focus.
- No Close bar above these screens: the frames draw none.
- Both writes succeed or the screen reports a failure.

## Verification

| Command                                                                             | Result                                                                                                          |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run test:full` (`NODE_OPTIONS=--no-experimental-webstorage`)                   | pass: backend 374 files / 3788 tests; frontend 335 files / 2667 tests; shared-utils 1 file / 16 tests           |
| `npm run typecheck --workspace=@mandarin/backend`                                   | pass                                                                                                            |
| `npm run build`                                                                     | pass (frontend type-check included)                                                                             |
| `npm run lint`                                                                      | pass: 0 errors, 34 warnings; the backend workspace has 6 errors in quiz and review nest files, not touched here |
| `npm run format:check`                                                              | pass                                                                                                            |
| `npm run check`                                                                     | pass: 13 of 13 gates                                                                                            |
| `npm run design-audit:foundation`                                                   | pass: no page-anatomy, mode/chrome or session/route findings                                                    |
| `npm run check:page-inventory`, `check:registry-stories`, `check:module-boundaries` | pass                                                                                                            |

Not run here: `npm run test-storybook` (no story changed; a merge gate) and `npm run test:integration --workspace=@mandarin/backend` (the story is not the epic's last).

## Status

- Commits: —
- Landed: the start screen at `/start` (choice of Everyday talk or HSK exam, Skip, Continue, Try again after a failed save) on the registered-only route; the focus and goal writes on Continue; the skip write on Skip; the guest redirect on `/start` and `/start/tone`; the return to the linking page; `features/first-visit` with its services, hook and tests.
- Not done / limitations: the choice is a radio group, not the frame's pill pair; `/start/tone` still renders the earlier tone-gate page until story 52-3 replaces it; the Menu entries and the Today notes belong to stories 52-4 and 52-7; the `GoalRouterWizard` files stay unrouted until a later story removes them; the migration `20261228141959_add_user_first_run_skips` is not applied to the Neon database and needs an owner-run deploy before the endpoints work there.
