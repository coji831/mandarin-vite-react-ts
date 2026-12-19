---
purpose: "Story 38-7 — Audio-first session UI"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 38-7: Audio-first session UI

**Status:** completed

## Requirement

**As a** fast_casual learner, **I want** a replay button and a 5 s answer window on review and quiz, **so that** I can practise by ear.

Surfaces `/practices/review` and `/practices/quiz`; see the README design note.

### Acceptance criteria

- [x] Replay is a shared `Button` with `Icon` "audio"; the window is a spine `Chip` ("5 s", then "Time's up"). _Verify: component tests._
- [x] On expiry the answer is revealed and the learner rates it; no auto-advance. _Verify: test._
- [x] Loading, empty, error, offline and audio-failure states render per the design note. _Verify: state tests._

### Rules

- Decisions 3, 4, 5 (README): native `<audio>` via the existing hook, Chip text only, no auto-advance.
- Never call `apiClient` from a component; tokens only; `role="status"` and reduced-motion static text.

## Verification

| Command                                                       | Result               |
| ------------------------------------------------------------- | -------------------- |
| `npm run format:check`                                        | pass                 |
| `npm run lint`                                                | 0 errors             |
| `npm run lint:css --workspace=@mandarin/frontend`             | 0 errors             |
| `npm run build`                                               | pass                 |
| `npm test`                                                    | pass (changed scope) |
| `npx vitest run src/features/audio-first src/features/review` | 123 passed           |

## Status

- Commits: see the epic README story table (derived by `npm run epic:close`).
- Landed: `features/audio-first` (answer-window hook, cue view and container, state view), wired into `ReviewView` and `QuizSessionPage` on the `fast_casual` track only; `revealAnswer` on expiry; offline disables rating.
- Spine gap for the owner: spine has no `AudioPlayer`; interim is the existing audio hook (its manager owns the native audio element) plus shared `Button` and `Icon` "audio". No local audio component built.
- Limitations: `/v1/review/items` does not yet send `responseWindowMs` or `replayAllowed`, so review falls back to the shared 5 s constant; guests have no track, so the guest Empty state is unreachable; the quiz question view keeps its own `AudioPlayer` button beside the cue.
