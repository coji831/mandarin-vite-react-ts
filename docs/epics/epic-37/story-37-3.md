---
purpose: "Story 37-3 — Nudges: zero-output flag, below-pace, events"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 37-3: Nudges: zero-output flag, below-pace, events

**Status:** planned

## Requirement

**As a** Standard-track learner, **I want** a nudge when I have not spoken for two weeks or am behind pace, **so that** I speak before the exam, not after it.

Nudges read SRS and reading activity through barrels; they never gate a route.

### Acceptance criteria

- [ ] Zero-output flag: two prior completed ISO weeks with 0 spoken minutes and SRS or reading activity. _Verify: unit test._
- [ ] Below-pace applies from Wednesday UTC when the week is under pace. _Verify: pinned-clock test._
- [ ] `SpeakingNudge` insert is idempotent; each nudge raises once per week. _Verify: repeated-GET test._
- [ ] `ActivityService.record` emits `speaking_zero_output_flagged` and `speaking_session_logged`; no new event type. _Verify: event test._
- [ ] Nudges are raised only for `standard_hsk` via `LearnerTrackService.getTrack`. _Verify: fast_casual test._

### Rules

- GET status carries one idempotent side effect, guarded by the unique insert.
- Import other modules by barrel only.

## Verification

| Command                                  | Result  |
| ---------------------------------------- | ------- |
| `npm test --workspace=@mandarin/backend` | pending |
| `npm run check:module-boundaries`        | pending |

## Status

- Commits: 30
- Not done / limitations: none
