# Test report: Epic 41 / Story 41-9 (Path-Switch Bridge verification)

**Scope:** Month-4 simulation, zero-duplicate carryover, persistence and replay, recognition-before-handwriting lock, degradation path.
**Measured:** 2026-12-20 (close-time run, not carried forward).
**Raw output:** `logs/verify-41-9-simulation-20261220-134823.log` (gitignored; local evidence only).
**Suite:** `apps/backend/src/modules/bridge/services/__tests__/verification-41-9.test.ts` (12 passed, exit 0).

## Month-4 simulation (AC1, AC9, AC10)

| Measure | Result |
| --- | --- |
| Carried audio count (`carriedAudioCount`) | 300 |
| `audio_spoken` rows retained after switch | 100% (SRS rows deep-equal pre/post) |
| Duplicate `(tier, lexical item)` rows | 0 |
| Queue rows (`BridgeQueueItem`) | 207 |
| Queue tier counts | tier 1: 150, tier 2: 40, tier 3: 2, tier 4: 15 |
| Max items per day | 10 (offsets 0-20) |
| `PathTransitionEvent` rows per switch | 1 |
| Replay with same `Idempotency-Key` | returns the same transition, writes no rows |

Fixture: 300 mastered `audio_spoken` HSK 1-2 words, 5 in-progress audio decoys, 150 HSK 1-2 characters (40 in the handwriting subset), 3 grammar patterns (2 eligible).

## Recognition-before-handwriting lock (AC8)

- A locked Tier 2 item returns 409 `BRIDGE_TIER_LOCKED` through the controller.
- The lock clears once its `digital_recognition` row is passing (`studyCount > 0`).
- Unknown or foreign bridge item id returns 404 `NOT_FOUND`.

## Degradation path (AC6)

- Frontend `CarryoverSummary` test (5 passed): the error state states the reason and fires manual placement; guest renders null.

## Commands

| Command | Result |
| --- | --- |
| `npx vitest run --root apps/backend src/modules/bridge/services/__tests__/verification-41-9.test.ts` | 12 passed |
| `npx vitest run --root apps/backend src/modules/bridge` | 9 files, 72 passed |
| `npx vitest run src/features/bridge/components/CarryoverSummary` (apps/frontend) | 5 passed |

## Error catalogue (BRIDGE_NOT_FAST_CASUAL, BRIDGE_TIER_LOCKED)

Both codes are registered as 409 in `ERROR_MESSAGES` and `BRIDGE_ERROR_STATUS` (`packages/shared-constants/src/index.js`, typed in `index.d.ts`).
