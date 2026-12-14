---
purpose: "Implementation record for story 28.5 — the four Top 200 casual-rank invariants measured on the seeded table, the rolled-back mutation fixtures, the named guard test and the overlap join"
status: completed
last-verified: 2026-12-14
type: story
---

# Implementation 28-5: Top 200 Casual Rank Without Gap or Duplicate

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-5-top-200-casual-rank.md`](../../business-requirements/epic-28-hsk-dataset/story-28-5-top-200-casual-rank.md)
> **Last Updated:** December 14, 2026
> **Status:** Completed
> **Key Commit:** `c54e8da5` — docs(story-28-5): prove Top 200 casual rank invariants

## Technical Scope

Artifact-only record — no code, content or schema change. The seeded `Word.casualSpokenRank` table is
measured against the four rank invariants, proven with two rolled-back mutation fixtures, and paired with
the existing source-file guard test and the HSK 1–2 overlap join. This doc is the committed record; raw
outputs live in the gitignored `verification-artifacts/epic-28-hsk-dataset.md` §28.5.

**Files:** none — artifact-only; this implementation doc is the committed record.

## Implementation Details

### Q1 — the four rank invariants on the seeded table

Run against the seeded Postgres database via a one-off Prisma `$queryRawUnsafe` script (deleted after the
run):

```sql
SELECT COUNT(*)::int AS "rows",
       COUNT("casualSpokenRank")::int AS "nonNull",
       MIN("casualSpokenRank")::int AS "minRank",
       MAX("casualSpokenRank")::int AS "maxRank",
       COUNT(DISTINCT "casualSpokenRank")::int AS "distinctRanks"
FROM "Word";
```

Measured: `rows = 10,943`, `nonNull = 200`, `minRank = 1`, `maxRank = 200`, `distinctRanks = 200`.

The literal query counts all `Word` rows, so `rows` is 10,943; the invariants are the non-null count
(200), min (1), max (200) and distinct count (200). The same query scoped with
`WHERE "casualSpokenRank" IS NOT NULL` returns `200 | 200 | 1 | 200 | 200`.

### Q2 — overlap with HSK 1–2

```sql
SELECT COUNT(*)::int AS "rankedWords",
       COUNT(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM "WordHskLevel" whl WHERE whl."wordId" = w."id" AND whl."hskLevel" IN (1, 2)
       ))::int AS "rankedInL12",
       COUNT(DISTINCT w."id")::int AS "distinctRankedIds"
FROM "Word" w
WHERE w."casualSpokenRank" IS NOT NULL;
```

Measured: `rankedWords = 200`, `rankedInL12 = 200`, `distinctRankedIds = 200`. All 200 ranked words are
HSK 1–2 and every ranked word keeps one `Word` row (200 rows = 200 distinct ids).

### Source-file guard (unchanged, green) — the file-level half

`study-tags-seed.test.ts:79-87` — **"ranks exactly the top 200 words by frequencyRank"** — recomputes the
expected 200 from `frequencyRank` in `words.json` and asserts equality (density and uniqueness by
construction).

`npm run test:integration --workspace=@mandarin/backend -- tests/integration/study-tags-seed.test.ts --run`
— **Test Files 1 passed (1), Tests 4 passed (4)**, exit 0.

### Mutation fixture A — null rank (rolled back)

```sql
-- inside BEGIN … ROLLBACK
UPDATE "Word" SET "casualSpokenRank" = NULL WHERE "casualSpokenRank" = 200;
-- Q1 then re-run
```

Transcript: `updateRowCount = 1`; mutated Q1 `rows = 10,943, nonNull = 199, minRank = 1, maxRank = 199,
distinctRanks = 199`; invariant flags `nonNullOk = false, minOk = true, maxOk = false, distinctOk = false`
— the check reports the break. After rollback Q1 is back to `nonNull = 200, minRank = 1, maxRank = 200,
distinctRanks = 200`.

### Mutation fixture B — duplicate rank (rolled back)

```sql
-- inside BEGIN … ROLLBACK
UPDATE "Word" SET "casualSpokenRank" = 199 WHERE "casualSpokenRank" = 200;
-- Q1 then re-run
```

Transcript: `updateRowCount = 1`; mutated Q1 `rows = 10,943, nonNull = 200, minRank = 1, maxRank = 199,
distinctRanks = 199`; invariant flags `nonNullOk = true, minOk = true, maxOk = false, distinctOk = false`
— the check reports the duplicate/gap. After rollback Q1 is back to `maxRank = 200, distinctRanks = 200`.

### Derivation (verbatim from `word-tags.json` `derivedFrom`)

> "DERIVED, not measured: casualSpokenRank is the frequencyRank ordering (top 200, non-null).
> isFoundationalAnchor is the top 100 by the same ordering. Neither is a spoken-corpus measurement;
> epics 35/38 consume them and may replace them with measured ranks."

The rank is **not** measured spoken frequency; epics 35 and 38 are named as the future measured
replacement.

### No-change and idempotency evidence

- `git diff --exit-code -- content/seed/phase2/word-tags.json` → exit 0 (empty); no rank value or word id
  changed.
- `git diff --exit-code -- apps/backend/prisma/schema.prisma` → exit 0 (no column/index changed).
- Rolled-back clear-and-reapply of the 200 file ranks inside one transaction returned Q1
  `nonNull = 200, minRank = 1, maxRank = 200, distinctRanks = 200` before rollback — the re-applied set is
  value-idempotent.
- Measured code note: `applyStudyTags` (`apps/backend/prisma/sync-helpers.ts:1425-1508`) is **not**
  hash-gated — it clears and re-sets flags/ranks inside one transaction on every seed run. A seed re-run
  would therefore be value-idempotent but would not write zero rows; the full `prisma db seed` was not
  re-run because no data file changed.

## Architecture Integration

`content/seed/phase2/word-tags.json` feeds `applyStudyTags` (`sync-helpers.ts:1425`) through seed step 34
(`seed.ts:582-589`), which writes `Word.casualSpokenRank` (schema `:459`, index `:475`) with one
`UPDATE … FROM (VALUES …)` over the 200 ids. The guard test is file-level; the table query is the
database-level half. Story 28.6 consumes this ranked set for audio resolution; Story 28.10 asserts the 200;
epics 35 and 38 consume or replace the ordering; `WordHskLevel` gives the HSK 1–2 overlap without
duplicating `Word` rows.

```
word-tags.json (200 ranks + derivedFrom) → applyStudyTags → Word.casualSpokenRank (200, 1..200)
            ↓ guarded by                                     ↓ consumed by
study-tags-seed.test.ts:79-87                     Story 28.6 audio · Story 28.10 gate · Epics 35/38
```

## Technical Challenges & Solutions

```
Problem: the design spec's Q1 comment expected the first column ("rows") to be 200, but the literal query
counts every row in "Word" (10,943).
Solution: recorded the literal result (rows = 10,943; invariants nonNull 200, min 1, max 200, distinct 200)
and the scoped query WHERE casualSpokenRank IS NOT NULL (200 | 200 | 1 | 200 | 200) beside it. The AC's
four invariants hold and the mutation fixtures fire.
```

```
Problem: the AC's verification hint says "the seed writes zero rows on re-run", but applyStudyTags has no
hash gate — it clears and re-sets the flags/ranks inside one transaction.
Solution: recorded the measured mechanism rather than claiming zero writes; proved value-idempotency with a
rolled-back clear-and-reapply returning the same 200 | 1 | 200 | 200 invariants; no full re-seed was run
because word-tags.json is unchanged.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no endpoints touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — none touched; writer and test verified at `prisma/sync-helpers.ts` and `tests/integration/study-tags-seed.test.ts`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `Word.casualSpokenRank` seeded from `content/seed/phase2/word-tags.json`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                                                                           | Result                                                                                  |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Q1 against seeded Postgres (literal)                                                            | `rows = 10,943`, `nonNull = 200`, `minRank = 1`, `maxRank = 200`, `distinctRanks = 200` |
| Q1 scoped `WHERE casualSpokenRank IS NOT NULL`                                                  | `200                                                                                    | 200 | 1   | 200  | 200` |
| Q2 overlap join                                                                                 | `rankedWords = 200`, `rankedInL12 = 200`, `distinctRankedIds = 200`                     |
| Guard test `study-tags-seed.test.ts:79-87` ("ranks exactly the top 200 words by frequencyRank") | 4 passed (4), exit 0                                                                    |
| Mutation A (rank 200 → NULL, rolled back)                                                       | `nonNull = 199`, `maxRank = 199`, `distinctRanks = 199`; rollback restored              |
| Mutation B (rank 200 → 199, rolled back)                                                        | `distinctRanks = 199`, `maxRank = 199`; rollback restored                               |
| Rolled-back clear-and-reapply of the 200 ranks                                                  | Q1 unchanged: `200                                                                      | 1   | 200 | 200` |
| `git diff --exit-code -- content/seed/phase2/word-tags.json`                                    | exit 0 (empty)                                                                          |
