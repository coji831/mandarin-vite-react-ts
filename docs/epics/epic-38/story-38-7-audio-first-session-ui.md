---
purpose: "Story 38-7 — Audio-first session UI"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 38-7: Audio-first session UI

**Status:** planned

## Requirement

**As a** fast_casual learner, **I want** a replay button and a 5 s answer window on review and quiz, **so that** I can practise by ear.

Surfaces `/practices/review` and `/practices/quiz`; see the README design note.

### Acceptance criteria

- [ ] Replay is a shared `Button` with `Icon` "audio"; the window is a spine `Chip` ("5 s", then "Time's up"). _Verify: component tests._
- [ ] On expiry the answer is revealed and the learner rates it; no auto-advance. _Verify: test._
- [ ] Loading, empty, error, offline and audio-failure states render per the design note. _Verify: state tests._

### Rules

- Decisions 3, 4, 5 (README): native `<audio>` via the existing hook, Chip text only, no auto-advance.
- Never call `apiClient` from a component; tokens only; `role="status"` and reduced-motion static text.

## Verification

| Command        | Result |
| -------------- | ------ |
| `npm run test` | —      |

## Status

- Commits: —
- Not done / limitations: —
