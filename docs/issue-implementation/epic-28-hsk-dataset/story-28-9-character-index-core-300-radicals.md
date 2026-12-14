---
purpose: "Implementation record for story 28.9 — add the Character frequencyRank index by hand-written migration, record the Core-300 as a query with its planner verdict, and state the radical validation rule as it is"
status: completed
last-verified: 2026-12-14
type: story
---

# Implementation 28-9: Character Frequency Index, Core-300 Query, Radical Path

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-9-character-index-core-300-radicals.md`](../../business-requirements/epic-28-hsk-dataset/story-28-9-character-index-core-300-radicals.md)
> **Last Updated:** December 14, 2026
> **Status:** Completed
> **Key Commit:** `8d0b0345` — feat(story-28-9): add Character frequencyRank index migration

## Technical Scope

One access-path change to `Character`: `@@index([frequencyRank])` plus the derivation comment on the
column, delivered by one hand-written additive migration (no column, constraint, model or row rewrite).
The Core-300 set stays a **query** — no Core-300 table, materialised view or second source. The radical
half records the existing 20-record set and the validation rule as it actually is; the rule and the
radical files are unchanged, with the 80 remaining records deferred to EXP-01.

**Files:**

- `apps/backend/prisma/schema.prisma` — **update**: `@@index([frequencyRank])` on `Character` (between
  `@@index([hskLevel])` and `@@index([isHskHandwritingSubset])`) and the `frequencyRank` derivation
  comment citing `build-word-character-junction.ts:186-191`.
- `apps/backend/prisma/migrations/20261214120000_add_character_frequency_rank_index/migration.sql` —
  **NEW**: one `CREATE INDEX "Character_frequencyRank_idx" ON "Character"("frequencyRank");` with the
  Epic 27-style header and the `DROP INDEX` reversal comment.
- `apps/backend/tests/integration/character-frequency-index.test.ts` — **NEW**: read-only DB guard on
  the index shape (`pg_indexes`) and the Core-300 query result; skips when no DB is reachable.
- `docs/issue-implementation/epic-28-hsk-dataset/story-28-9-character-index-core-300-radicals.md` —
  **NEW**: this record.
- `docs/business-requirements/epic-28-hsk-dataset/story-28-9-character-index-core-300-radicals.md` —
  **update**: closed with as-built outcome.

## Implementation Details

### Schema edit

```prisma
  frequencyRank       Int? // e.g. 22 — derived rank over per-character word counts (build-word-character-junction.ts:186-191), not corpus frequency
```

```prisma
  @@index([glyph])
  @@index([strokeCount])
  @@index([classification])
  @@index([phoneticComponentId])
  @@index([hskLevel])
  @@index([frequencyRank])
  @@index([isHskHandwritingSubset])
```

The column value is a derived rank over per-character word counts
(`apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`), not corpus text frequency.

### Migration and apply

```sql
-- Reviewed migration (Epic 28 / Story 28.9): the Character frequencyRank index.
-- Additive only: one index, no column, no constraint, no row rewrite.
-- Hand-written for the same reason as the Epic 27 migrations: `prisma migrate dev`
-- refuses to run on this repository (an already-applied migration was edited afterwards).
CREATE INDEX "Character_frequencyRank_idx" ON "Character"("frequencyRank");

-- Hand-written reversal (Prisma migrations are forward-only; prove it on a scratch DB):
--   DROP INDEX "Character_frequencyRank_idx";
```

`prisma migrate dev` refuses on this repository (an applied migration was edited afterwards), so the
migration follows the Epic 27 hand-written precedent. `npx prisma generate` ran after the schema edit
even though the client types do not change; `npx prisma validate` reported the schema valid.

- `npx prisma migrate status` before → 35 migrations found; `20261214120000_add_character_frequency_rank_index` pending (exit 1).
- `npx prisma migrate deploy` → applied, exit 0. **Duration: 3,969 ms** wall clock on the seeded
  103,006-row `Character` table (includes CLI startup and Neon round-trip).
- `npx prisma migrate status` after → "Database schema is up to date!" (exit 0).

### Index existence

```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public' AND tablename = 'Character'
  AND indexname = 'Character_frequencyRank_idx';

-- Character_frequencyRank_idx | CREATE INDEX "Character_frequencyRank_idx" ON public."Character" USING btree ("frequencyRank")
```

### Core-300 query and planner verdict

```sql
SELECT "id", "glyph", "frequencyRank"
FROM "Character"
WHERE "frequencyRank" IS NOT NULL
ORDER BY "frequencyRank" ASC
LIMIT 300;
```

Result: **300 rows**, non-null, strictly ascending ranks 1..300 (of 2,971 non-null ranks on the
103,006-row table). Top 3: `不` (`ch_19981`, 1), `人` (`ch_20154`, 2), `子` (`ch_23376`, 3). First row
of the slice `不` (1); last `效` (`ch_25928`, 300). No table or model was created for Core-300.

```text
EXPLAIN (ANALYZE, BUFFERS) SELECT "id", "glyph", "frequencyRank"
FROM "Character" WHERE "frequencyRank" IS NOT NULL
ORDER BY "frequencyRank" ASC LIMIT 300;

Limit  (cost=0.29..836.11 rows=300 width=17) (actual time=0.023..0.263 rows=300 loops=1)
  Buffers: shared hit=293
  ->  Index Scan using "Character_frequencyRank_idx" on "Character"  (cost=0.29..8637.08 rows=3100 width=17) (actual time=0.022..0.239 rows=300 loops=1)
        Index Cond: ("frequencyRank" IS NOT NULL)
        Buffers: shared hit=293
Planning Time: 0.096 ms
Execution Time: 0.298 ms
```

**Verdict:** the planner chose `Index Scan using "Character_frequencyRank_idx"` naturally; with
`SET LOCAL enable_seqscan = off` the plan is identical (execution 0.290 ms), confirming the index path.

### Radical rule and deferral

Quoted verbatim from `scripts/validate-radical-content.ts:11-23`:

```ts
let violations = 0;

for (const entry of radicals) {
  if ("hskCharacters" in entry) {
    console.error(`❌ Violation: radical ${entry.id ?? entry.glyph} contains hskCharacters`);
    violations++;
  }
}

if (violations > 0) {
  process.exit(1);
}
console.log("✅ All radical entries clean — no hskCharacters found in radicals.json");
```

The rule is one rule — absence of an `hskCharacters` key — and `scripts/validate-radical-content.ts` is
unchanged in this commit. `content/radicals/radicals.json` (mirrored in
`content/seed/phase2/radicals.json`) holds **20 records**: `rad_0001` 一, `rad_0002` 丨, `rad_0003` 丶,
`rad_0008` 氵, `rad_0009` 亻, `rad_0018` 刂, `rad_0019` 力, `rad_0025` 白, `rad_0029` 又, `rad_0030` 口,
`rad_0032` 土, `rad_0034` 夂, `rad_0037` 大, `rad_0038` 女, `rad_0040` 宀, `rad_0041` 寸, `rad_0061` 心,
`rad_0064` 扌, `rad_0086` 火, `rad_0096` 王. The 50 and 100 counts require authoring 30 and 50 more records
(80 total, radicals 21–100) — authored content beyond this epic.

| Item                         | Status   | Receiver                                                 |
| ---------------------------- | -------- | -------------------------------------------------------- |
| radicals 21-100 (80 records) | deferred | EXP-01 — post-v1 content expansion (recorded 2026-12-14) |

## Architecture Integration

```
Character.frequencyRank (derived: build-word-character-junction.ts:186-191)
        ↓ @@index([frequencyRank]) / Character_frequencyRank_idx
Core-300 = SELECT id, glyph, frequencyRank ... ORDER BY frequencyRank ASC LIMIT 300
        ↓ query only (no table, no materialised view)
frequency-ordered character sets (query, not a second source)
```

The index orders `Character` for frequency-ordered reads alongside `CharacterHskLevel` (Epic 27). No
service, controller, route, payload, seed file or frontend surface changes.

## Technical Challenges & Solutions

```text
Problem: `prisma migrate dev` refuses to run on this repository because an already-applied
migration was edited afterwards (its only remedy is a reset).
Solution: hand-wrote the additive migration in the Epic 27 header style and applied it with
`npx prisma migrate deploy`, then verified with `npx prisma migrate status`. `prisma generate`
was still run after the schema edit as required.
```

```text
Problem: `npm run typecheck:prisma --workspace=@mandarin/backend` fails at prisma/seed.ts(584,50)
(`any[]` not assignable to `CharacterTagsFile`).
Solution: pre-existing and unrelated to this story (seed.ts is untouched by this diff); recorded
as pre-existing debt, not fixed here.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no endpoint touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — `Character` model in `apps/backend/prisma/schema.prisma`; `scripts/validate-radical-content.ts`; `apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `Character` read via Prisma `$queryRaw`; Core-300 is a query only, no table or model
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled from git history.

## Testing Implementation

| Check                                                                                                      | Result                                                                   |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `npx prisma validate` (from `apps/backend`)                                                                | schema valid, exit 0                                                     |
| `npx prisma migrate deploy`                                                                                | `20261214120000_add_character_frequency_rank_index` applied, exit 0      |
| Migration duration                                                                                         | 3,969 ms wall clock on seeded 103,006-row `Character`                    |
| `npx vitest run --config vitest.integration.config.ts tests/integration/character-frequency-index.test.ts` | 1 file, 2 tests passed, exit 0                                           |
| `npm run db:verify:pipeline:phase3 --workspace=@mandarin/backend`                                          | PASS 16/16, 0 failed, exit 0                                             |
| `npm run typecheck --workspace=@mandarin/backend`                                                          | exit 0                                                                   |
| `npm run typecheck:prisma --workspace=@mandarin/backend`                                                   | exit 2 — pre-existing `prisma/seed.ts(584,50)` `CharacterTagsFile` error |
| `npm run lint --workspace=@mandarin/backend`                                                               | exit 0                                                                   |

The new test is read-only: it queries `pg_indexes` for `Character_frequencyRank_idx` on
`public."Character" USING btree ("frequencyRank")` and asserts the Core-300 query returns 300 non-null
rows with ranks 1..300. When no database is reachable the suite is skipped via
`describe.skipIf(!db.available)`.
