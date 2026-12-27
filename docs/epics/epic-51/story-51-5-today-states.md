---
purpose: "Story 51-5: Today loading, error, done and offline states"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-5: Today states

**Status:** completed

## Requirement

**As a** learner, **I want** Today to say clearly what it is doing, **so that** an empty, failed or offline day is not a blank page.

### Acceptance criteria

- [ ] `today-loading`: the "Loading your session" notice over spine `Skeleton` blocks.
- [ ] `today-error`: the notice with a primary "Try again", then "Read something" (secondary); the `h1` is present.
- [ ] `today-done`: "Done for today", with the run counts after a run; with nothing due and no run, the card has no run
      counts (decided, question 6). "Read something" and "Practise speaking" (both secondary).
- [ ] `today-offline`: the wireframe notice ("Answers are kept on this device and sent later") above the plan card and
      Start. Ratings that cannot be sent go to `ratingOutbox`.

### Screens

| Screen          | Frame                                                                                              | Controls (variant · text → target)                                                                 | States                                                                                                                                                            | Value sources                                                                                                                                             |
| --------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `today-loading` | title row, alert "Loading your session…", two spine `Skeleton` cards                               | none                                                                                               | screen state: loading (owner confirms). Button rows not applicable: no button is shown while loading                                                              | none while loading; the step list (51-2) arrives later                                                                                                    |
| `today-error`   | title row, alert "We could not load your session. Your progress is safe."                          | `Button` `primary` "Try again" → `today-everyday`; `Button` `secondary` "Read something" → `read`  | screen state: error (owner confirms). Button set: default, hover, focus, pressed, disabled, loading                                                               | none; the message is fixed text                                                                                                                           |
| `today-done`    | card "Done for today", "14 reviewed · 3 words moved up · next review tomorrow"                     | `Button` `secondary` "Read something" → `read`; `Button` `secondary` "Practise speaking" → `speak` | screen state: empty (decided, question 6: with nothing due and no run, the card has no run counts). Button set: default, hover, focus, pressed, disabled, loading | "14 reviewed": ratings of this run; "3 words moved up": ratings that lengthened an interval; "next review tomorrow": `SrsCardState` rows due the next day |
| `today-offline` | alert "You are offline. Answers are kept on this device and sent later."; card as `today-everyday` | `Button` `primary` "Start" → `session-front`                                                       | screen state: offline. Button set: default, hover, focus, pressed, disabled, loading                                                                              | ratings that cannot be sent: `ratingOutbox` (`apps/frontend/src/features/review/services/ratingOutbox.ts`)                                                |

### Rules

- Every control lists its states: default, hover, focus, pressed, disabled, loading (Button); a row that does not apply
  carries its reason in the table.

## Verification

| Command                                                                                                                                                   | Result                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_OPTIONS=--no-experimental-webstorage npx vitest run src/features/today src/pages/__tests__/Dashboard.test.tsx` (from `apps/frontend`)               | Pass: 7 files, 33 tests. Covers the state precedence (`todayScreen.test.ts`), loading notice, error notice with Try again (reloads the list) and Read something, offline notice above the plan card with Start kept, done card with no run counts and Practise speaking, the reload and online hook (`useTodayView.test.tsx`), and the Dashboard loading shell. |
| `npm run build`                                                                                                                                           | Pass: workspace type-check and build (gate 4).                                                                                                                                                                                                                                                                                                                  |
| `npm run lint`                                                                                                                                            | Pass: 0 errors; the touched files add no warnings.                                                                                                                                                                                                                                                                                                              |
| `npm run lint:css --workspace=@mandarin/frontend`                                                                                                         | Pass: 0 errors; no stylesheet changed.                                                                                                                                                                                                                                                                                                                          |
| `npx prettier --check apps/frontend/src/features/today apps/frontend/src/features/dashboard/docs/design.md docs/epics/epic-51/story-51-5-today-states.md` | Pass (gate 1).                                                                                                                                                                                                                                                                                                                                                  |
| `npm run design-audit`                                                                                                                                    | No error in the touched files. One advisory warning on `features/today/components/TodayView.tsx` (uniform `gap-sm` rhythm), inherited from 51-4. Repo-wide totals are the pre-existing backlog (KF-006).                                                                                                                                                        |
| `npm run test:full`                                                                                                                                       | Not run at this story; run at epic close (gate 6).                                                                                                                                                                                                                                                                                                              |

## Status

- Commits: recorded by `npm run epic:close`.
- Built: `features/today/utils/todayScreen.ts` (`resolveTodayScreen`: offline, loading, error, done, ready); `TodayStateViews` (`today-loading`, `today-error`, `today-done`); `TodayView` draws the offline notice above the everyday or HSK frame; `useTodayView` returns `online` and `reloadStepList`; copy in `constants/copy.ts`.
- Decided (owner questions 5 and 6): `today-done` shows "Done for today" with no run counts, because no run exists until 51-6; the done card replaces the 51-4 "Nothing due today" line.
- Not done / limitations:
  - `today-resume` is 51-9.
  - The run counts ("14 reviewed · 3 words moved up · next review tomorrow") are not drawn: they need a run (51-6) and the `SrsCardState` source (51-8).
  - No rating is produced on Today in this story, so `ratingOutbox` is not written here; the offline notice only tells the learner that answers are kept. Wiring the outbox belongs to the run (51-6) and the session flow (51-9).
  - The `today-back` stub is not reached from `/` (epic 53 owns the activity source).
  - The focus save-failure treatment that 51-4 deferred to 51-5 is not drawn: the screen states above do not include it, and the wireframe has no frame for it.
