---
purpose: "Implementation record for story 27.1 — the nullable skill dimension and the widened SRS unique key"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 27-1: SRS Skill Dimension Migration

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-1-srs-skill-dimension-migration.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-1-srs-skill-dimension-migration.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed — closed with Epic 27 (2026-12-13). Preserved history (superseded; corrected 2026-12-15): "In Progress — built on `epic-27-lexical-mastery-spine`, migration applied to the dev database, awaiting the commit gate".

## Technical Scope

One nullable column and one widened unique key. Nothing is backfilled; `ReviewItem` is untouched. The unique
index is `NULLS NOT DISTINCT`, which Prisma cannot express, so the migration is hand-written and guarded by a
read-only integration test. No existing caller changed: the dimension parameter is trailing and optional.

**Files:**

- `apps/backend/prisma/schema.prisma` — update: `skillDimension String?`; `@@unique([userId, itemType, itemId, skillDimension])`
- `apps/backend/prisma/migrations/20261213225000_add_srs_skill_dimension/migration.sql` — **NEW**: add column, drop the 3-column unique, create the 4-column unique `NULLS NOT DISTINCT`
- `apps/backend/src/modules/review/repositories/ReviewRepository.ts` — update: dimension on `findByUserAndItem`/`upsert`; legacy (`null`) path via `findFirst` + transactional write
- `apps/backend/src/modules/review/types/review.ts` — update: optional `skillDimension` on the port's two methods
- `apps/backend/src/modules/review/repositories/__tests__/ReviewRepository.test.ts` — update: 5 dimension cases
- `apps/backend/tests/integration/srs-skill-dimension.test.ts` — **NEW**: read-only guard on the index definition

## Implementation Details

```prisma
model SrsCardState {
  skillDimension String? // nullable = legacy row studied before the dimension existed
  @@unique([userId, itemType, itemId, skillDimension])
}
```

```sql
CREATE UNIQUE INDEX "SrsCardState_userId_itemType_itemId_skillDimension_key"
    ON "SrsCardState"("userId", "itemType", "itemId", "skillDimension") NULLS NOT DISTINCT;
```

The dimension path uses the atomic `upsert` on the four-column compound key. The legacy (`null`) path cannot:
Prisma's generated compound-unique input types `skillDimension` as `string`, so `findUnique`/`upsert` reject a
`null`. The legacy path therefore runs `findFirst` + `update`/`create` inside `prisma.$transaction`.

## Architecture Integration

`ReviewService.recordRating` → `ReviewRepository.findByUserAndItem` → `ReviewRepository.upsert` →
`SrsCardState`. `ReviewService` still calls both with three arguments, so every existing item type keeps the
single `null` row it has today. `findByUserAndTypes`/`countDue` are untouched — the widened key does not
affect prefix queries.

## Technical Challenges & Solutions

```text
Problem: Prisma cannot express `NULLS NOT DISTINCT`, and its compound-unique input cannot carry `null`.
Solution: the clause lives in the hand-written migration; the repository branches — atomic upsert for a
dimension, transactional find-then-write for `null`. Proven against the database: a second
(userId, "radical", rad_proof, NULL) row is rejected with P2002, while (userId, "word", w_proof,
audio_spoken) and (..., digital_recognition) coexist. The synthetic rows were deleted after the proof
(3 rows before cleanup, 0 after).
```

```text
Problem: `prisma migrate dev` refuses to run on this repository.
Solution: it aborts with "The migration `20260626000000_add_radical_progress` was modified after it was
applied" and offers only `prisma migrate reset` (drops all data). The migration was therefore written by hand
— the pattern this repo already uses where Prisma cannot generate the SQL
(`20260821175536_add_srs_card_state` emits CREATE EXTENSION the same way) — and applied with
`prisma migrate deploy`. Recorded because the Prisma instruction file says to use `migrate dev`; that command
is unavailable until the applied-file edit is reconciled.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `SrsCardState`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                                   | Result                                                                           |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `npx prisma validate`                                   | schema valid                                                                     |
| `npx prisma migrate deploy`                             | `20261213225000_add_srs_skill_dimension` applied (31 migrations found)           |
| `npx vitest run src/modules/review`                     | 3 files / 28 tests pass                                                          |
| `tests/integration/srs-skill-dimension.test.ts`         | 3/3 pass — index has `NULLS NOT DISTINCT`, column nullable, 3-column key gone    |
| Behavioural proof (direct Prisma, temp script, deleted) | duplicate dimension → P2002; duplicate `NULL` → P2002; second dimension coexists |
| `npm run build` (both workspaces)                       | exit 0                                                                           |
| `npm run lint`                                          | 0 errors (29 pre-existing warnings)                                              |
| `npm run test:full` (backend)                           | **60 files / 694 tests pass**                                                    |

**The P0-1 coverage ledger moved with the code.** `src/nest/guards/__tests__/optional-auth-coverage.test.ts`
pins each optional-`userId` declaration by file and line. Adding lines above `findByUserAndTypes` and
`countDue` shifted four rows (`ReviewRepository.ts` 83→131 and 165→220, `types/review.ts` 54→60, plus the two
cited reject lines 86→134 and 166→221). The dispositions were re-reviewed and are unchanged — both methods
still structurally reject `undefined` before any Prisma call — so only the line numbers moved.

**Not yet done:** the reversal has not been executed — the down SQL sits in the migration file's footer, and
running it means re-applying afterwards, so it is a close-phase check on a scratch database. No commit exists.
