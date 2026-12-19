---
purpose: "Story 38-4 — Band test and track switch"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 38-4: Band test and track switch

**Status:** planned

## Requirement

**As a** reviewer, **I want** a simulated-week band test and a track-switch test, **so that** the 80/20/0 claim is measured, not asserted.

Integration tests over a generated learner.

### Acceptance criteria

- [ ] Simulated week lands 75-85 / 15-25 / exactly 0. _Verify: band test._
- [ ] Switching to `standard_hsk` re-admits writing on the next request, no restart or logout. _Verify: switch test via `LearnerTrackService.setTrack`._

### Rules

- Decision 2 (README). The test setup is the only caller of `setTrack`.

## Verification

| Command        | Result |
| -------------- | ------ |
| `npm run test` | —      |

## Status

- Commits: —
- Not done / limitations: —
