---
purpose: "Story 52-7: today notes for skipped steps"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-7: Today notes for skipped steps

**Status:** planned

## Requirement

**As a** learner who skipped a step, **I want** a reminder on Today, **so that** I can do it when ready.

### Acceptance criteria

- [ ] `today-nofocus` shows after Skip and `today-tone-reminder` after Do this later, never for an account with no recorded skip.
- [ ] The "Study setup" links under Today are removed, and the signed-in Menu has "Learning goal" (`/start`) and
      "Listening practice" (`/start/tone`).

### Screens

| Screen                | Frame                                                         | Controls (variant · text → target)                     | States  | Value sources      |
| --------------------- | ------------------------------------------------------------- | ------------------------------------------------------ | ------- | ------------------ |
| `today-nofocus`       | title with Menu, notice, plan card, Start, tabs               | secondary · Choose focus -> `start`; primary · Start   | default | `first-run`, focus |
| `today-tone-reminder` | title with Menu, focus toggle, notice, plan card, Start, tabs | secondary · Do it now -> `tone-intro`; primary · Start | default | `first-run`        |

### Rules

- The notes show only on Today's plan view, not on loading, error, offline, resume, back or done.
- One note at a time: carry failed, then focus, then listening. `today-nofocus` draws no focus toggle.
- If `first-run` cannot be read, Today shows with no note.
- `pageReachability.test.tsx` reaches both pages through the Menu.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
