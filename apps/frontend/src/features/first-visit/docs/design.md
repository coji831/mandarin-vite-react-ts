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

## Today notes for skipped steps (story 52-7)

- `features/today` reads the skip with `fetchFirstRunState` (`GET /v1/preferences/first-run`), on mount and again after a
  focus is saved. A failed read shows Today with no note.
- One note at a time, on the plan view only (not loading, error, offline, resume, back or done): carry failed, then the
  focus note (`startSkipped`, no focus toggle, links to `/start`), then the listening note (`toneCheckSkipped`, beside the
  focus toggle, links to `/start/tone`). The chooser is `features/today/utils/todayNote.ts`.
- Finishing practice clears the tone skip on the server, so Today no longer shows the listening note.
- The Menu entries for the two steps are in `AppTopBar` (story 52-4).

## Guest Today and the sample (story 52-5)

| Piece                            | Role                                                                                      |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `components/GuestToday.tsx`      | container for `/` as a guest: owns `useGuestSampleDone`, navigates                        |
| `components/GuestTodayView.tsx`  | presentational `today-guest` (offer) and `today-guest-done` (done state)                  |
| `components/GuestSample.tsx`     | container for `/session` as a guest: owns `useGuestSample`; a finished device goes to `/` |
| `components/GuestSampleView.tsx` | presentational card, answer, sentence and summary frames                                  |
| `hooks/useGuestSample.ts`        | the step (front, answer, read, summary), the meaning toggle, Skip, rating and Finish      |
| `hooks/useGuestSampleDone.ts`    | whether this device has a finished sample, read once at mount                             |
| `services/guestSampleStorage.ts` | the record in `localStorage` (`mandarin:guest-sample`), validated on read                 |
| `types.ts`                       | `GuestSampleRecord`: `{ word, rating, doneAt, userId? }`                                  |

- The sample is one fixed word (茶, chá, tea) and one fixed sentence; it calls no API, so it has no load error.
- Nothing is written until Finish. Close part way returns to `/` and keeps nothing.
- "Skip this" on the card goes to the sentence with `rating: null`. "Again" and "Good" keep the rating; no request carries it.
- Finish saves the record once and shows the summary. A device with a record opens `today-guest-done` on `/`, and `/session`
  sends it there.
- A record from an earlier day still reads as done. A record with a `userId` is another account's and reads as absent.
- Storage that is blocked or full degrades to no record without throwing.
- Guests have no path to listening practice: no link on either guest frame.
- `/session?type=` and `/session?filter=` keep the review for everyone (`SessionPage`).

## Carry the sample into the account (story 52-6)

| Piece                                     | Role                                                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pages/RegisterPage.tsx`                  | after a created account: carry (focus once, then rating), then `/start`; a failed send still opens `/start` |
| `services/guestSampleCarryService.ts`     | `carryGuestSample` (first attempt), `resendCarryRating` (Try again), `isCarryWaiting`; one send in flight   |
| `services/guestSampleStorage.ts`          | `readStoredGuestSample`, `markGuestSample` (unmarked records only), `clearGuestSample`                      |
| `hooks/useGuestSampleCarry.ts`            | `failed`, `sending`, `send`, `retry`; `failed` starts true when a rating for this account waits             |
| `features/today/components/TodayView.tsx` | the carry-failed notice above the plan card, with Try again                                                 |

- The guest focus is saved once, at the first attempt, and only when the guest chose one (`hasGuestFocus`). Try again never sends it again.
- The rating goes to `POST /v1/review/result` as `{ itemType: "word", itemId, rating, skillDimension: "digital_recognition" }`.
  The `itemId` is the `wordId` from `GET /v1/readers/words/:glyph` for 茶, never a fixed id.
- The record is cleared only when the rating lands. A skipped card (`rating: null`) sends nothing and is cleared.
- A record marked for another account is ignored. Signing in to an existing account carries nothing.
