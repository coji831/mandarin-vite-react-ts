---
purpose: "Story 52-1: no locks between study paths"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-1: No locks between study paths

**Status:** completed

## Requirement

**As a** learner, **I want** every area open, **so that** a skipped check never blocks me.

### Acceptance criteria

- [x] `GET /v1/study/queue` answers without a tone pass; the `TONE_GATE_REQUIRED` screens are gone.
- [x] A `fast_casual` learner can save a writing result: the refusal is removed from `QuizService`, `ReviewService`
      and `HandwritingRatingService`.
- [x] The business model records the new decision replacing BM-3 and the one-way bridge.

### Rules

- The business model's lock text changes too (the Learn row and the "BM-3 prerequisite" paragraph).
- The `TONE_GATE_REQUIRED` screens sit in the unrouted dashboard strip, so removing them is dead-code removal.
- Sign-in, admin refusal and release flags stay.
- Removed tests are replaced by tests of the open behaviour.

## Verification

| Command                                           | Result                                                                                                                                                                                                |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full`                               | pass: backend 369 files / 3741 tests; frontend 333 files / 2656 tests; shared-utils 1 file / 16 tests (run with `NODE_OPTIONS=--no-experimental-webstorage`, Node 26 locally; `engines` pins Node 24) |
| `npm run typecheck --workspace=@mandarin/backend` | pass                                                                                                                                                                                                  |
| `npm run build`                                   | pass                                                                                                                                                                                                  |
| `npm run lint`                                    | pass: 0 errors, 34 warnings, none in touched files                                                                                                                                                    |
| `npm run format:check`                            | pass                                                                                                                                                                                                  |
| `npm run check`                                   | pass: 13 of 13 gates                                                                                                                                                                                  |

## Status

- Commits: —
- Landed: the tone-gate guard and its study-queue wiring are removed, so `GET /v1/study/queue` answers every caller; the dashboard strip's gated state is removed; the writing refusal is removed from `QuizService`, `ReviewService` and `HandwritingRatingService`, with its HTTP 403 mapping and the `HandwritingSuppressedError` class; the business model records BM-5 in place of BM-3 and the BM-4 one-way bridge.
- Not done / limitations: the `TONE_GATE_REQUIRED` and `HANDWRITING_SUPPRESSED` entries in `packages/shared-constants` remain (a shared contract, left for a follow-up); the `DailyPlanStrip` component stays unrouted and is not deleted here; the epic's story-status row is not changed.
