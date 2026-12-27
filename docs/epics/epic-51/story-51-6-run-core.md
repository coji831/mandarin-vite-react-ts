---
purpose: "Story 51-6: the /session run core from front to answer, miss, read and sentence"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-6: Run core

**Status:** planned

## Requirement

**As a** learner, **I want** to answer the steps of today's session in order, **so that** I finish what is due.

The `/session` route is `session_page` (`apps/frontend/src/shared/constants/paths.ts`). It hides the tabs while the
session runs (`TAB_HIDDEN_SCREENS`, `sessionOnly: true`, `apps/frontend/src/shared/constants/tabs.ts`). The existing
`ReviewPage` (`apps/frontend/src/pages/practices/ReviewPage.tsx`) keeps its URL-driven picker until this story replaces it.

### Acceptance criteria

- [ ] Screens: `session-front`, `session-answer`, `session-miss`, `session-read`, `session-read-rated`, `session-sentence`.
- [ ] Frame: Close top left (to the resume state), "Step n of 4" top right, progress bar, main button at the bottom,
      "Skip this" above it.
- [ ] Front: Show answer (primary). Answer: Again, Good, Easy (secondary, one row). Miss: the tone line, "Play slowly",
      "Saved as Again", Continue.
- [ ] Read: the known-words line, tappable tokens that open the 51-3 sheet, "Show meaning", Play, "I understood it".
- [ ] "Answer saved" is inline text on `session-read-rated`.
- [ ] Sentence: a text input, Record, Play mine, Finish.
- [ ] Bare `/session` is the run; `/session?type=&filter=` still opens the existing review.

### Rules

- The tabs stay hidden for every run screen.
- Reuse the reader's tokens and audio, and `usePitchCapture` for recording (no scoring).

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: the write step is 51-7; "Report" is epic 57.
