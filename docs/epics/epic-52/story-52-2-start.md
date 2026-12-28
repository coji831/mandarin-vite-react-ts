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

- [ ] Continue saves focus and track, then opens the tone check.
- [ ] Skip records the skip and opens Today.
- [ ] A failed save shows `start-savefail` and keeps the choice.

### Screens

| Screen           | Frame                                                       | Controls (variant · text → target)                                                                         | States                                | Value sources                  |
| ---------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------ |
| `start`          | title, question, one pair of choices; buttons at the bottom | choice · Everyday talk / HSK exam; secondary · Skip -> `today-nofocus`; primary · Continue -> `tone-intro` | default, pressed, loading on Continue | choice preset to Everyday talk |
| `start-savefail` | as `start` with a notice                                    | secondary · Skip; primary · Try again                                                                      | error                                 | the failed request             |

### Rules

- Guests keep the choice on the device and write no track.
- Both writes succeed or the screen reports a failure.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
