---
purpose: "Story 28.9 — add the Character frequency index by migration, record the Core-300 as a query, and state the radical validation rule as it actually is"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 28.9: Character Frequency Index, Core-300 Query, Radical Path

**Last Updated:** December 15, 2026

## Description

**As the** loop epics,
**I want** characters addressable by frequency and the Core-300 derivable by query,
**So that** frequency-ordered character sets are a query rather than a new table.

## Business Value

The epic's AC7 states that `Character` "carries `@@index([frequencyRank])`". Measured on 2026-12-14: it
does not — `Character`'s index block then (`apps/backend/prisma/schema.prisma:244-249`; current
`:264-271`, with the index added at `:269` by this story) had no `frequencyRank` entry, and the only
such index in the schema was on `Word` (`:474` then; `:507` current). The column exists
(`:215` then; `:235` current) but its value is **derived from per-character word counts**
(`apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`), so "frequency" here means word
coverage, not corpus text frequency — a distinction that has to survive in a comment or it will be
misread.

The radical half of the epic's boundary is in the same state. `content/seed/phase2/radicals.json` and
`content/radicals/index.json` hold **20** radicals, and "content-validated" keys off a single rule —
absence of an `hskCharacters` key — in `scripts/validate-radical-content.ts:11-23`. There is **no
Core-300 query anywhere**. The epic's "20 → 50 → 100" is 80 authored radical records, which is content
work this epic does not own; what it can own is the rule, the query and the index.

## Acceptance Criteria

- [x] A migration adds `@@index([frequencyRank])` to `Character` and changes nothing else: no column, no
      constraint, no data rewrite. _Verify: the migration diff names exactly one index; the reversal is
      recorded._
      _Verified: `20261214120000_add_character_frequency_rank_index/migration.sql` holds exactly one `CREATE INDEX` (`Character_frequencyRank_idx`) plus the footer `DROP INDEX "Character_frequencyRank_idx";` reversal; `schema.prisma` adds only `@@index([frequencyRank])` and the `frequencyRank` comment; `pg_indexes` returned `CREATE INDEX "Character_frequencyRank_idx" ON public."Character" USING btree ("frequencyRank")`; `npx prisma migrate deploy` exit 0 and `migrate status` up to date; recorded in artifact §28.9._
- [x] The Core-300 query text, its 300 rows and the planner's verdict are recorded in the verification
      artifact, and no Core-300 table or model is created. _Verify: the artifact holds the query and its
      output; `schema.prisma` gains no model._
      _Verified: artifact §28.9 records the query, the 300-row result (non-null, strictly ascending ranks 1..300 of 2,971 non-null; top 3 不, 人, 子) and the `EXPLAIN (ANALYZE, BUFFERS)` plan showing `Index Scan using "Character_frequencyRank_idx"` (execution 0.298 ms; identical with `enable_seqscan = off`); `schema.prisma` gains no model and no Core-300 table/materialised view was created._
- [x] `Character.frequencyRank`'s derivation is stated next to the index (schema comment or the
      seed-pipeline guide table) as per-character word counts, not corpus frequency. _Verify: the
      sentence cites `apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`._
      _Verified: `schema.prisma:235` (`:215` at the 2026-12-14 run) carries `// e.g. 22 — derived rank over per-character word counts (build-word-character-junction.ts:186-191), not corpus frequency`, and artifact §28.9 repeats it._
- [x] The radical validation rule is stated as it is — one rule, absence of `hskCharacters` — and the
      20-record set is recorded with the 50 and 100 counts marked as authored content beyond this epic.
      _Verify: the rule is quoted from `scripts/validate-radical-content.ts:11-23`; the artifact's
      deferral table records the 80 records as `deferred` to **EXP-01 — post-v1 content expansion
      (recorded 2026-12-14)**._
      _Verified: artifact §28.9 quotes `scripts/validate-radical-content.ts:11-23` verbatim (the single `"hskCharacters" in entry` check) and lists the 20 records of `content/radicals/radicals.json` (mirrored in `content/seed/phase2/radicals.json`), marking the 50/100 counts as 30 + 50 more authored records; deferral table row `radicals 21-100 (80 records) → deferred → EXP-01 — post-v1 content expansion (recorded 2026-12-14)`._
- [x] If the radical rule changes, it changes in the script and the story records the new rule — no
      doc-only redefinition of "content-validated". _Verify: any change to the rule appears in the same
      commit as the script diff._
      _Verified: the rule is unchanged — no diff to `scripts/validate-radical-content.ts` in this commit; the artifact states the rule as quoted from the script._
- [x] The migration's duration on a seeded database is recorded, since `Character` is a 103,006-row
      table. _Verify: the timing line is in the artifact._
      _Verified: artifact §28.9 records **3,969 ms** wall clock for `npx prisma migrate deploy` on the seeded 103,006-row `Character` table (includes Prisma CLI startup and Neon round-trip)._

## Business Rules

1. **One index, one migration, no rewrite.** The column is populated; only its access path changes.
2. **Core-300 is a query, never a table.** A materialised set drifts from `frequencyRank` and becomes a
   second source.
3. **"Content-validated" means what the script does.** A stronger definition is a code change, not a
   wording change.
4. **Authoring 80 radicals and 127 grammar patterns is out of scope.** Both counts are recorded as
   `deferred` with receivers named — the 127 grammar patterns to **Epic 35 — HSK 1–2 grammar authoring**,
   the 80 radicals to **EXP-01 — post-v1 content expansion** (both recorded 2026-12-14); neither is
   asserted.
5. **D6 is settled: the index is in scope as one migration** (owner, 2026-12-14), and Core-300 stays a
   query — no table, no materialised set, no second source.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.3: Recognition-Character Scope** _(link to [`story-28-3-recognition-character-scope.md`](story-28-3-recognition-character-scope.md))_ (Sibling — both read `CharacterHskLevel` and `frequencyRank`)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Sibling — both touch verification tooling)
- **Epic 35** (Receiver — HSK 1–2 grammar authoring including the 127 patterns, recorded 2026-12-14)
- **EXP-01** (Receiver — the 80 radical records, radicals 21–100, recorded 2026-12-14)
- **Epic 27** (Predecessor — the per-level character labels this index orders)
- **Epic 27-M1** (Retired predecessor — the radical expansion path was carried from there)

## As-built outcome (2026-12-14)

Measured against the seeded Postgres database on branch `epic-28-hsk-dataset`:

- **Schema:** `Character` gains `@@index([frequencyRank])` (`schema.prisma:269` current; `:249` in the
  2026-12-14 snapshot, between `hskLevel` and `isHskHandwritingSubset`) and the `frequencyRank` derivation comment (`schema.prisma:235` current; `:215` in the snapshot) citing
  `build-word-character-junction.ts:186-191`; no column, constraint, model or data rewrite.
- **Migration:** `20261214120000_add_character_frequency_rank_index` (hand-written, Epic 27 header style)
  — one `CREATE INDEX "Character_frequencyRank_idx" ON "Character"("frequencyRank");` and the
  `DROP INDEX` reversal comment. Applied with `npx prisma migrate deploy` (exit 0) in **3,969 ms** wall
  clock on the 103,006-row `Character` table; `migrate status` before showed it pending, after reported
  "Database schema is up to date!".
- **Index:** `pg_indexes` → `Character_frequencyRank_idx | CREATE INDEX
"Character_frequencyRank_idx" ON public."Character" USING btree ("frequencyRank")`.
- **Core-300 query:** `SELECT "id", "glyph", "frequencyRank" FROM "Character" WHERE "frequencyRank" IS
NOT NULL ORDER BY "frequencyRank" ASC LIMIT 300;` → **300 rows**, non-null, strictly ascending ranks
  1..300 (2,971 non-null ranks on 103,006 rows); top 3 `不` (1), `人` (2), `子` (3); last of slice `效`
  (`ch_25928`, 300). No Core-300 table, materialised view or model created.
- **Planner verdict:** `EXPLAIN (ANALYZE, BUFFERS)` chose `Index Scan using
"Character_frequencyRank_idx"` with `Index Cond: ("frequencyRank" IS NOT NULL)` naturally (execution
  0.298 ms, shared hit=293); `SET LOCAL enable_seqscan = off` gave the identical plan.
- **Radicals:** rule unchanged — quoted verbatim from `scripts/validate-radical-content.ts:11-23` (one
  rule: absence of an `hskCharacters` key); no script diff. `content/radicals/radicals.json` (and
  `content/seed/phase2/radicals.json`) holds **20 records**; the 50/100 counts require 30 + 50 more
  authored records (80 total, radicals 21–100) deferred to **EXP-01 — post-v1 content expansion
  (recorded 2026-12-14)**.
- **Tests/gates:** `npx prisma validate` valid; new
  `tests/integration/character-frequency-index.test.ts` 1 file / 2 tests passed (exit 0);
  `db:verify:pipeline:phase3` PASS 16/16; backend `typecheck` exit 0; `lint` exit 0. (Pre-existing,
  unrelated: `typecheck:prisma` fails at `prisma/seed.ts(584,50)`.) Artifact §28.9 in the gitignored
  `verification-artifacts/epic-28-hsk-dataset.md`.

## Implementation Status

- **Status**: completed
- **PR**: #70
- **Merge Date**: 2026-12-14
- **Key Commit**: `cb60d0de` — feat(story-28-9): add Character frequencyRank index migration
