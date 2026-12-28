---
purpose: Design spec for the first-visit start screen and its skipped steps (Epic 52 / Story 52-2)
status: active
last-verified: 2026-12-28
type: feature-design
---

# First visit: start screen (Epic 52 / 52-2)

## Structure

| Piece                                | Role                                                                                          |
| ------------------------------------ | --------------------------------------------------------------------------------------------- |
| `pages/learn/start/StartPage.tsx`    | route target for `/start` (thin)                                                              |
| `components/StartScreen.tsx`         | container: owns `useStartChoice`                                                              |
| `components/StartScreenView.tsx`     | presentational: question, two-choice radio group, Skip and Continue/Try again                 |
| `components/RegisteredOnlyRoute.tsx` | guard for `/start` and `/start/tone`: a guest goes to `/`                                     |
| `hooks/useStartChoice.ts`            | choice state, Continue (focus, then goal, then listening practice), Skip (record, then Today) |
| `services/firstRunService.ts`        | `PUT /v1/preferences/first-run`                                                               |

Focus and goal writes reuse `features/focus` (`putFocus`) and `features/goal-router` (`submitGoalDecision`).

## Behaviour

- The choice is preset to the saved focus (`hsk` is HSK exam; otherwise Everyday talk).
- Everyday talk and HSK exam send `horizon: open`, `handwriting: some`; the objective is `everyday` or `certification`.
- Continue saves the focus and the goal. A failure keeps the choice and shows the neutral notice; the primary reads Try again.
- Continue opens the listening practice (`start_tone`), or the page in `location.state.from` when a goal link opened the screen.
- Skip records `start` as skipped, then opens Today, even when that write fails.
- A guest at `/start` or `/start/tone` is sent to `/`.

## Not in this feature

- The listening practice itself (story 52-3) replaces the page at `/start/tone`; until then that path renders the earlier page.
- The Menu entries and Today notes read the skip (stories 52-4 and 52-7).
