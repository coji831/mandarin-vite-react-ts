---
purpose: "Story 38-4 — Band test and track switch"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 38-4: Band test and track switch

**Status:** completed

## Requirement

**As a** reviewer, **I want** a simulated-week band test and a track-switch test, **so that** the 80/20/0 claim is measured, not asserted.

Integration tests over a generated learner.

### Acceptance criteria

- [x] Simulated week lands 75-85 / 15-25 / exactly 0. _Verify: band test._
- [x] Switching to `standard_hsk` re-admits writing on the next request, no restart or logout. _Verify: switch test via `LearnerTrackService.setTrack`._

### Rules

- Decision 2 (README). The test setup is the only caller of `setTrack`.

## Verification

| Command                                                                  | Result |
| ------------------------------------------------------------------------ | ------ |
| `npx vitest run tests/fast-casual-band-week.test.ts` (in `apps/backend`) | 2 pass |
| `npm run format:check`                                                   | pass   |
| `npm run lint`                                                           | pass   |
| `npm run lint:css --workspace=@mandarin/frontend`                        | pass   |
| `npm run build`                                                          | pass   |
| `npm test`                                                               | pass   |
| `npm run check:commit-message`                                           | pass   |

## Status

- Commits: 2d6a50d3
- Landed: `apps/backend/tests/fast-casual-band-week.test.ts` (week band test, track-switch test via `LearnerTrackService.setTrack`; in-memory persistence, no DB).
- Not done / limitations: no composer defect found; the DB-backed `learner-track` integration stays opt-in.
