---
purpose: "Story 41-4 — Idempotent bridge confirm transaction (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-4: Confirm transaction

**Status:** planned

## Requirement

**As a** learner confirming the switch, **I want** the switch to happen once and completely, **so that** a retry never duplicates my queue or my credit.

One database transaction writes the track change, the `PathTransitionEvent` and the `BridgeQueueItem` rows.

### Acceptance criteria

- [ ] `POST /v1/bridge/confirm` is added to `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`) as `bridgeConfirm`, and is documented from that entry.
- [ ] AC9: one confirm writes `BridgeQueueItem` rows and exactly one `PathTransitionEvent`.
- [ ] AC10: a replay with the same `Idempotency-Key` returns the existing transition and writes no second `PathTransitionEvent`, no duplicate `BridgeQueueItem` rows and no second credit run.
- [ ] The track write goes through `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.BRIDGE)`.

### Rules

- `TRACK_SOURCES.BRIDGE = "bridge"` is an additive member of Epic 30's `TRACK_SOURCES` (`packages/shared-constants/src/learning-tracks.js:21-25`). Existing members are unchanged. Recorded here and in the README.
- Module: the bridge module is new (no folder under `apps/backend/src/modules/` today).

## Verification

| Command                                             | Result |
| --------------------------------------------------- | ------ |
| `npx vitest run` on the confirm test (apps/backend) | —      |

## Status

- Commits: none yet.
- Not done / limitations: none planned.
