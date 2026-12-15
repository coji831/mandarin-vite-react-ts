---
purpose: "Implementation record for story 27.3 — PhaseGate.track and the append-only LearnerTrackHistory"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 27-3: Learner Track and Append-Only History

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed — closed with Epic 27 (2026-12-13). Preserved history (superseded; corrected 2026-12-15): "In Progress — built on `epic-27-lexical-mastery-spine`, migration applied, awaiting the commit gate".

## Technical Scope

One nullable column on the learner record, one insert-only table, and a single transactional write path. No
route, no client, no composer.

**Files:**

- `apps/backend/prisma/schema.prisma` — update: `PhaseGate.track String?`; new `LearnerTrackHistory` model
- `apps/backend/prisma/migrations/20261213230500_add_learner_track/migration.sql` — **NEW**
- `packages/shared-constants/src/learning-tracks.js` — **NEW**: `LEARNING_TRACKS`, `TRACK_SOURCES`, `isLearningTrack`
- `packages/shared-constants/src/index.js`, `src/index.d.ts` — update: exports
- `packages/shared-constants/src/__tests__/learning-tracks.test.js` — **NEW**
- `apps/backend/src/modules/progression/repositories/LearnerTrackRepository.ts` — **NEW**: `findTrack`, `listHistory`, `setTrack`
- `apps/backend/src/modules/progression/services/LearnerTrackService.ts` — **NEW**: validation + delegation
- `apps/backend/src/modules/progression/nest/progression.module.ts` — update: provider + export (no controller)
- `apps/backend/src/modules/progression/services/__tests__/LearnerTrackService.test.ts` — **NEW**
- `apps/backend/tests/integration/learner-track.test.ts` — **NEW**: opt-in DB proof

## Implementation Details

```ts
return prisma.$transaction(async (tx) => {
  const gate = await tx.phaseGate.findUnique({ where: { userId }, select: { track: true } });
  const previousTrack = gate?.track ?? null;
  if (previousTrack === track) return { changed: false, track, previousTrack };

  await tx.phaseGate.upsert({ where: { userId }, update: { track }, create: { userId, track } });
  await tx.learnerTrackHistory.create({ data: { userId, track, previousTrack, source } });
  return { changed: true, track, previousTrack };
});
```

`setTrack` is the repository's only mutating method; `findTrack` and `listHistory` complete the surface. The
gate is upserted so a learner who chooses a track before any progress exists still gets a learner record with
`currentPhase` at its default.

## Architecture Integration

`LearnerTrackService` is a `ProgressionModule` provider, exported for epic 30 without a controller — there is
no route in this epic, so no client can set a track. `PhaseGate` already owns `currentPhase`, and BM-3 calls
that row "the learner record"; `track` sits beside it. `User` stays identity-only (no pedagogy on the auth
record), and the retired epic-40 `LearnerProfile` is still not resurrected.

## Technical Challenges & Solutions

None of note. Two decisions recorded: a same-value set is a no-op with no history row (otherwise "switches"
would inflate every idempotent call), and no default track is written at signup, guest creation or first
login — `null` is the only honest representation of "not chosen".

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route added
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `PhaseGate` + `LearnerTrackHistory`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                          | Result                                                                                              |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/progression`       | 5 files / 64 tests pass (7 new)                                                                     |
| `npm test` (`packages/shared-constants`)       | track constant test green                                                                           |
| `RUN_DB_WRITE_TESTS=1 … learner-track.test.ts` | 1/1 pass — null before choice, one row per real switch, repeat is a no-op, `currentPhase` untouched |
| `npm run build`                                | exit 0                                                                                              |
| `npm run lint`                                 | 0 errors                                                                                            |

The unit suite also pins the repository surface (`findTrack`, `listHistory`, `setTrack` only), so an update or
delete path for history cannot be added without failing a test.
