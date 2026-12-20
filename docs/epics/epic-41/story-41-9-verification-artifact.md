---
purpose: "Story 41-9 — Verification artifact: Month-4 simulation, zero-duplicate, lock evidence and degradation test"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 41-9: Verification artifact

**Status:** completed

## Requirement

**As a** closer of this epic, **I want** one record of the switch's evidence, **so that** the close does not rely on memory.

Runs last. Writes the structured record `verification-artifacts/test-report-41-9.md`, following the existing `<type>-<epic>-<story>.<ext>` naming.

### Acceptance criteria

- [x] AC1: Month-4 simulation (300 mastered `audio_spoken` words) switches with zero duplicate lexical rows and 100% `audio_spoken` retained.
- [x] AC9 and AC10 evidence: row counts for `BridgeQueueItem` and `PathTransitionEvent`, and the replay result.
- [x] AC8 evidence: the `BRIDGE_TIER_LOCKED` response for a locked Tier 2 item.
- [x] AC6 evidence: the degradation-path test lands on manual placement with the stated reason.

### Rules

- Results are measured at close, never carried forward. Raw output goes to `logs/` via `npm run logs:capture`.

## Verification

| Command                                                                                                     | Result                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/bridge/services/__tests__/verification-41-9.test.ts` (apps/backend, simulation) | 12 passed. Month-4: 300 mastered `audio_spoken` words carried (`carriedAudioCount` 300), 100% retained (SRS rows deep-equal pre/post), 0 duplicate `(tier, lexical item)` rows. Log: `logs/verify-41-9-simulation-20261220-134823.log` |
| `npx vitest run src/modules/bridge` (apps/backend)                                                          | 9 files, 72 passed                                                                                                                                                                                                                     |
| `npx vitest run src/features/bridge/components/CarryoverSummary` (apps/frontend, AC6 degradation)           | 5 passed (error state states the reason and fires manual placement; guest renders null)                                                                                                                                                |
| `npm run format:check`                                                                                      | pass                                                                                                                                                                                                                                   |
| `npm run lint`                                                                                              | 0 errors, 30 warnings (pre-existing)                                                                                                                                                                                                   |
| `npm run lint:css --workspace=@mandarin/frontend`                                                           | 0 errors, 6 warnings (pre-existing)                                                                                                                                                                                                    |
| `npm run build`                                                                                             | exit 0                                                                                                                                                                                                                                 |
| `npm test` (changed scope)                                                                                  | 82 passed                                                                                                                                                                                                                              |

Month-4 simulation fixture: 300 mastered `audio_spoken` HSK 1-2 words, 5 in-progress audio decoys, 150 HSK 1-2 characters (40 handwriting subset), 3 grammar patterns (2 eligible). Result: queue of 207 rows (tier 1: 150, tier 2: 40 all locked, tier 3: 2, tier 4: 15), each tier's queue count equal to its residual for tiers 1, 2 and 4, 10 items per day at most across offsets 0-20, one `PathTransitionEvent`, replay returns the same transition with no new rows, locked Tier 2 item returns 409 `BRIDGE_TIER_LOCKED`, and the lock clears once its `digital_recognition` row is passing.

Acceptance evidence:

- [x] AC1: Month-4 simulation switches with zero duplicate lexical rows and 100% `audio_spoken` retained (verification-41-9 suite).
- [x] AC9 and AC10 evidence: `BridgeQueueItem` rows equal the transition's `queueItemCount` (207); one `PathTransitionEvent`; replay writes nothing.
- [x] AC8 evidence: `BRIDGE_TIER_LOCKED` 409 response for a locked Tier 2 item.
- [x] AC6 evidence: degradation-path test lands on manual placement with the stated reason (`CarryoverSummary` test, frontend).

## Status

**Status:** completed. Adds the verification suite `apps/backend/src/modules/bridge/services/__tests__/verification-41-9.test.ts`. Schema, migrations and the radical progress migration are unchanged.

- Commits: this story's single commit, `test(epic-41): add bridge verification suite`.
- Artifact: `verification-artifacts/test-report-41-9.md` (local, gitignored per `verification-artifacts/README.md`; not committed). It records the Month-4 numbers, the lock, the degradation path and the raw log path `logs/verify-41-9-simulation-20261220-134823.log` (gitignored).
- Not done / limitations: AC6 evidence is the frontend component test, since manual placement is a UI behaviour; the backend suite does not exercise it.
