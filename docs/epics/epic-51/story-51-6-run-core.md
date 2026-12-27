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
- [ ] The step line is text "Step n of 4" above the prompt.
- [ ] A miss shows `session-miss`; Start-to-answer uses `Button` primary.
- [ ] `session-read` audio uses a `Button` secondary "Play" (spine gap: audio playback); Record is hidden.

### Rules

- The tabs stay hidden for every run screen.
- Tokenised text in read and answer uses a `Chip` glyph with subtitle (spine gap).

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run test:frontend` | Pending: filled at story close       |

## Status

- Commits: —
- Not done / limitations: canvas and recorder are not in this story.
