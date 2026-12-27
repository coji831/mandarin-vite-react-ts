---
purpose: "Story 51-3: word sheet component and save route, opened in the shared Sheet"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-3: Word sheet and save route

**Status:** planned

## Requirement

**As a** learner, **I want** to open a word from a session and save it, **so that** I can review it later.

Depends on the shared `Sheet` (`apps/frontend/src/shared/components/Sheet/Sheet.tsx`, epic 50 story 50-3).

### Acceptance criteria

- [ ] The word sheet opens in the shared `Sheet`: bottom sheet on a phone, side panel on desktop.
- [ ] The sheet's Save control is a `Button` `primary`; Close is the Sheet's own close.
- [ ] A save route records the word for the learner; a failed save shows an error, not a silent drop.
- [ ] Screens covered: `session-word-ni`, `session-word-xihuan`, `session-word-he`, `session-word-cha`, `session-word-ma`.

### Rules

- Consumed by 54 and 57: the component and route are a seam contract.
- Tokenised text (ruby) is a spine gap; a `Chip` glyph with subtitle is the workaround.

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run test:frontend` | Pending: filled at story close       |

## Status

- Commits: —
- Not done / limitations: ruby rendering waits on spine.
