---
purpose: Design spec for the first-visit start screen, its skipped steps and the listening practice (Epic 52 / Stories 52-2, 52-3)
status: active
last-verified: 2026-12-28
type: feature-design
---

# First visit: start screen and listening practice (Epic 52 / 52-2, 52-3)

## Structure

| Piece                                  | Role                                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------------------- |
| `pages/learn/start/StartPage.tsx`      | route target for `/start` (thin)                                                              |
| `components/StartScreen.tsx`           | container: owns `useStartChoice`                                                              |
| `components/StartScreenView.tsx`       | presentational: question, two-choice radio group, Skip and Continue/Try again                 |
| `components/RegisteredOnlyRoute.tsx`   | guard for `/start` and `/start/tone`: a guest goes to `/`                                     |
| `hooks/useStartChoice.ts`              | choice state, Continue (focus, then goal, then listening practice), Skip (record, then Today) |
| `services/firstRunService.ts`          | `PUT /v1/preferences/first-run`                                                               |
| `components/ListeningPractice.tsx`     | container for `/start/tone`: owns `useListeningPractice` (story 52-3)                         |
| `components/ListeningPracticeView.tsx` | presentational frames: intro, tones, pair, load error                                         |
| `hooks/useListeningPractice.ts`        | frames, drill load, pair progression, local check, Do this later and Finish practice writes   |
| `hooks/useSpokenSequence.ts`           | speaks a list of characters one at a time through `useAudioItemPlayback`                      |
| `utils/listeningChoices.ts`            | the two readings, their random order, and the characters of a pair                            |

Focus and goal writes reuse `features/focus` (`putFocus`) and `features/goal-router` (`submitGoalDecision`).

## Behaviour

- The choice is preset to the saved focus (`hsk` is HSK exam; otherwise Everyday talk).
- Everyday talk and HSK exam send `horizon: open`, `handwriting: some`; the objective is `everyday` or `certification`.
- Continue saves the focus and the goal. A failure keeps the choice and shows the neutral notice; the primary reads Try again.
- Continue opens the listening practice (`start_tone`), or the page in `location.state.from` when a goal link opened the screen.
- Skip records `start` as skipped, then opens Today, even when that write fails.
- A guest at `/start` or `/start/tone` is sent to `/`.

## Listening practice (story 52-3)

- `/start/tone` shows the frames in order: intro (Continue, Do this later), tones (Play, Back, Do this later, Continue),
  then 20 pairs from `GET /v1/tone-gate/drills`. The spoken tone check (`features/tone-gate`) is no longer routed.
- Each pair plays its two characters one at a time as text to speech, offers two readings in random order, and is
  checked locally: Check is disabled until a choice, then the answer reads right or wrong in text before the next pair.
  The wrong reading is the two readings swapped. No answer is sent or saved.
- Progress reads `Listening practice: N of 20`; the last pair's primary reads Finish practice.
- Do this later records `toneCheck` as skipped; Finish practice clears it. Both then open Today (`dashboard_page`). A
  failed write still opens Today.
- A failed drill load shows the load error with Try again (loads again) and Do this later.
- Leaving part way starts again at pair 1; nothing is kept on the device.
- A guest at `/start/tone` is sent to `/` by `RegisteredOnlyRoute`.
- Audio that cannot play shows the unavailable notice; Play stays available.

## Not in this feature

- The Menu entries and Today notes read the skip (stories 52-4 and 52-7).
