---
purpose: "Story 52-2: start screen and skipped steps"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-2: Start screen and skipped steps

**Status:** planned

## Requirement

**As a** new learner, **I want** to say what I am learning for, or skip, **so that** Today fits me.

### Acceptance criteria

- [ ] Continue saves focus and track, then opens the listening practice.
- [ ] Skip records the skip, sets the standard HSK track when the account has none, and opens Today; a failed Skip
      write still opens Today.
- [ ] Opened from a "choose your learning goal" link, Continue returns there.
- [ ] A guest at `/start` or `/start/tone` is sent to `/`.
- [ ] A failed save shows `start-savefail` and keeps the choice.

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

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
