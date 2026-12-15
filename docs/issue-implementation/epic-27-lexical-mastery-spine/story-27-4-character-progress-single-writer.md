---
purpose: "Implementation record for story 27.4 — CharacterProgress becomes a pure projection with exactly one writer"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 27-4: Character Progress: One Writer and a Parity Proof

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-4-character-progress-single-writer.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-4-character-progress-single-writer.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed — closed with Epic 27 (2026-12-13). Preserved history (superseded; corrected 2026-12-15): "In Progress — built on `epic-27-lexical-mastery-spine`, awaiting the commit gate".

## Technical Scope

`CharacterProgress` is now derived, never incremented: every field is recomputed from the learner's
`digital_recognition` SRS rows for the words containing the character, inside the same transaction that writes
the SRS row. Nothing else writes the table.

**Files:**

- `apps/backend/src/modules/review/services/RecognitionProjection.ts` — **NEW**: `recomputeCharacterProgress` (pure), `projectWordRecognition` (the only mutator)
- `apps/backend/src/modules/review/repositories/ReviewRepository.ts` — update: `upsert` accepts an `afterWrite(tx)` callback and runs it in the same transaction; shared `writeWithin`
- `apps/backend/src/modules/review/types/review.ts` — update: the port's `upsert` signature
- `apps/backend/src/modules/review/services/ReviewService.ts` — update: `word` + `digital_recognition` passes the projection callback
- `apps/backend/src/modules/review/services/__tests__/RecognitionProjection.test.ts` — **NEW**: pure mapping, projection, one-writer scan
- `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts` — update: callback only for word + recognition
- `apps/backend/tests/integration/character-progress-projection.test.ts` — **NEW**: opt-in DB parity + gate proof

## Implementation Details

```ts
export function recomputeCharacterProgress(rows: RecognitionSourceRow[]): CharacterProjection {
  const studyCount = rows.reduce((t, r) => t + r.studyCount, 0);
  const correctCount = rows.reduce((t, r) => t + r.correctCount, 0);
  return {
    studyCount,
    correctCount,
    confidence: studyCount > 0 ? correctCount / studyCount : 0,
    nextReview: rows.length ? new Date(Math.min(...rows.map((r) => r.nextReview.getTime()))) : null,
    currentDelay: rows.length ? Math.min(...rows.map((r) => r.intervalDays)) : null,
    lapseCount: rows.reduce((t, r) => t + r.lapses, 0),
  };
}
```

Because the projection is recomputed rather than incremented, parity is exact by construction: the stored row
and a fresh recomputation are the same function of the same rows. The evaluation is also correct when a
character appears in several words — counts sum, the earliest due date and the shortest interval win.

## Architecture Integration

`ReviewService.recordRating` → `ReviewRepository.upsert(..., afterWrite)` → `$transaction` → `projectWordRecognition(tx, …)`
→ `CharacterProgress.upsert`. `ProgressionService` keeps reading the table unchanged
(`checkCharacterCountGate` counts `confidence > 0`; `computeKnownWordRatio` filters on the same), so the two
Phase gates now see real data for the first time. Thresholds are untouched.

## Technical Challenges & Solutions

```
Problem: two writes (SRS + projection) must not be able to half-succeed.
Solution: `ReviewRepository.upsert` takes an `afterWrite(tx)` callback and opens one
`prisma.$transaction` for the pair. The dimension-only path still uses the atomic compound-key upsert when
no callback is given, so the common case did not get slower.

Problem: the parity definition has to be unambiguous.
Solution: the projection is defined as a pure recomputation over the recognition rows of every word that
contains the character, not as an increment of the last rating. A character shared by two words therefore
sums, and the DB test compares the stored row to `recomputeCharacterProgress` field by field.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `SrsCardState` → `CharacterProgress`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                                          | Result                                                                                            |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/review`                            | 4 files / 39 tests pass (incl. one-writer source scan)                                            |
| `RUN_DB_WRITE_TESTS=1 … character-progress-projection.test.ts` | 3/3 pass — one row per character, stored == recomputed, audio leaves it untouched, count gate > 0 |
| `npm run build`                                                | exit 0                                                                                            |
| `npm run lint`                                                 | 0 errors                                                                                          |

The one-writer check is a source scan over `src/**` for `.characterProgress.(create|upsert|update|delete…)`; it
asserts the only match is `RecognitionProjection.ts`, so a second writer fails a test rather than a review.

**Scope note:** the count gate is proven here; the comprehension ratio's re-point is story 27.8, which carries
its own parity proof (the ratio currently reads the same `confidence > 0` filter, so it is already unblocked).
