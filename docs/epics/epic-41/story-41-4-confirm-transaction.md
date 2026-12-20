---
purpose: "Story 41-4 — Idempotent bridge confirm transaction (backend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 41-4: Confirm transaction

**Status:** completed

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

| Command                                                                          | Result                                                                                          |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/bridge` (apps/backend, confirm service + controller) | pass: AC9 single transition and queue rows, AC10 replay and P2002 race, guest, 409, 400         |
| `npm run format:check`                                                           | pass                                                                                            |
| `npm run lint`                                                                   | pass (0 errors)                                                                                 |
| `npm run build`                                                                  | pass (exit 0)                                                                                   |
| `npm run typecheck --workspace=@mandarin/backend`                                | pass (exit 0)                                                                                   |
| `npm run test:full`                                                              | pass (exit 0; backend 230 files, 2418 tests)                                                    |
| `npm test` (changed scope)                                                       | shared-constants and shared-utils pass; one frontend WordPopover test failed once, passes alone |

## Status

- Commits: the story commit `feat(epic-41): add confirm transaction` (SHA derived by `epic:close`).
- Landed: `POST /v1/bridge/confirm` (`bridgeConfirm` in `ROUTE_PATTERNS`), `BridgeModule`, one transaction
  writing the `bridge` track change, one `PathTransitionEvent` and the `BridgeQueueItem` rows; the
  `Idempotency-Key` maps to a deterministic `transition_id`; guest returns `{ transition: null }`;
  `TRACK_SOURCES.BRIDGE` added (additive to Epic 30); `LearnerTrackService.setTrack` takes an optional
  transaction client.
- Not done / limitations: the key is not stored as a column (see the deviation note below); the route is
  documented from its `ROUTE_PATTERNS` entry only, with no `openapi.yaml` row; the Month-4 simulation
  (AC1, AC9 end-to-end) is 41-9.
- Deviations from the story's expectations: (1) no `Idempotency-Key` column exists in the 41-1 schema and
  schema is not edited here, so the key is hashed into `transition_id`; (2) a confirm from a learner not on
  `fast_casual` returns 409 `BRIDGE_NOT_FAST_CASUAL`; (3) `target_hsk_level` is fixed at 2.
