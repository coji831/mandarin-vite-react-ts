---
purpose: "Story 51-5: Today loading, error, done and offline states"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-5: Today states

**Status:** planned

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

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: `today-resume` is 51-9.
