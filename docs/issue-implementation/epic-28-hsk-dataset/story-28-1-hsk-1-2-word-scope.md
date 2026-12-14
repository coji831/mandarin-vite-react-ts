---
purpose: "Implementation record for story 28.1 — the HSK 1–2 word denominator measured by query, the ≥500 coverage floor, and the no-pruning proof"
status: completed
last-verified: 2026-12-14
type: story
---

# Implementation 28-1: HSK 1–2 Word Scope and the Coverage Floor

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-1-hsk-1-2-word-scope.md`](../../business-requirements/epic-28-hsk-dataset/story-28-1-hsk-1-2-word-scope.md)
> **Last Updated:** December 14, 2026
> **Status:** Completed
> **Key Commit:** `b065f483` — docs(story-28-1): record HSK 1-2 word scope and floor

## Technical Scope

Artifact-only record — no code, content or schema change. The HSK 1–2 word set is defined by query over
the stored `WordHskLevel` tags, its size is asserted against the owner-set coverage floor of at least 500
words, and the measured totals are restated in the committed record (this doc) from the gitignored
verification artifact `verification-artifacts/epic-28-hsk-dataset.md` §28.1.

**Files:** none — artifact-only; this implementation doc is the committed record.

## Implementation Details

### The set query (Q1)

Run against the seeded Postgres database via a one-off Prisma `$queryRawUnsafe` script (deleted after the
run):

```sql
SELECT "hskLevel", COUNT(*)::int AS "junctionRows", COUNT(DISTINCT "wordId")::int AS "distinctWords"
FROM "WordHskLevel"
WHERE "hskLevel" IN (1, 2)
GROUP BY "hskLevel"
ORDER BY "hskLevel";

SELECT COUNT(DISTINCT "wordId")::int AS "distinctL12Words"
FROM "WordHskLevel" WHERE "hskLevel" IN (1, 2);
```

Measured result:

| hskLevel | junctionRows | distinctWords |
| -------- | ------------ | ------------- |
| 1        | 497          | 497           |
| 2        | 764          | 764           |

**1,261 junction rows** (497 L1 + 764 L2) over **1,244 distinct words** (17 words carry both L1 and L2).

### Count pair — syllabus label vs corpus state

**Syllabus 500 (2025 cumulative L2)** vs **corpus 1,261 junction rows / 1,244 distinct words**.

`500` is a syllabus label, not a corpus figure (the 2025 cumulative L2 value in
`packages/shared-constants/src/hsk-word-counts.js:35`). The requirement (D1, owner 2026-12-14) is a
**coverage floor of ≥500 words**, asserted over the 1,261 existing L1–L2 junction rows — never an exact
target, and never a reason to prune or re-tag.

### No-pruning evidence (Q2 + git)

```sql
SELECT (SELECT COUNT(*)::int FROM "Word") AS "words",
       (SELECT COUNT(*)::int FROM "WordHskLevel") AS "wordHskLevels";
```

Result: `Word = 10,943`, `WordHskLevel = 11,042`.

- `git diff --exit-code -- content/seed/phase2/word-hsk-levels.json content/seed/phase2/words.json` →
  exit 0 (empty diff).
- `git status --porcelain -- content/` → empty.

No `Word` row was deleted, re-tagged or merged, and no seed JSON was edited.

### Overlap rule (Q3)

```sql
SELECT COUNT(*)::int AS "rankedWords",
       COUNT(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM "WordHskLevel" whl WHERE whl."wordId" = w."id" AND whl."hskLevel" IN (1, 2)
       ))::int AS "rankedInL12",
       COUNT(*) FILTER (WHERE (
         SELECT COUNT(*) FROM "WordHskLevel" whl
         WHERE whl."wordId" = w."id" AND whl."hskLevel" IN (1, 2)
       ) > 1)::int AS "multipleL12Rows"
FROM "Word" w
WHERE w."casualSpokenRank" IS NOT NULL;
```

Result: `rankedWords = 200`, `rankedInL12 = 200`, `multipleL12Rows = 10`.

Every ranked word is a single `Word` row, all 200 are HSK 1–2, and no `(wordId, hskLevel)` pair repeats —
`@@id([wordId, hskLevel])` guarantees one `WordHskLevel` row per level. The 10 are ranked words carrying
one row at L1 and one at L2 (two rows, distinct levels), not duplicates.

### Deferred shortfall

| Item                                                                                   | Receiver                           |
| -------------------------------------------------------------------------------------- | ---------------------------------- |
| 57-distinct-word shortfall against the syllabus's 11,000 (10,943 distinct words today) | EXP-01 — post-v1 content expansion |

## Architecture Integration

The record reads the seeded `Word` and `WordHskLevel` tables that Epic 27's junction widening populated
(11,042 rows). It defines the denominator and floor that Story 28.2 (word→character coverage) and Story
28.10 (seed-count gate) consume. No new table, materialised view or runtime path is introduced.

```
Story 28.1 (query over WordHskLevel) → denominator 1,261 rows / 1,244 words, floor ≥500
            ↓ consumed by
Story 28.2 coverage assertion · Story 28.10 seed-count gate
```

## Technical Challenges & Solutions

```
Problem: the design spec's Q3 comment predicted 17 ranked words with tags at both L1 and L2, but the
measured query returned 10.
Solution: re-ran the exact query and a follow-up diagnostic — 17 is the global count of words with both
L1 and L2 tags, while 10 of them are in the 200 ranked set. Recorded the measured 10 in the artifact and
here; the AC assertion (200 ranked words, all L1–2, no duplicate (wordId, hskLevel) rows) holds.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — none touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — none touched
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres seeded from phase-2 JSON (`Word`, `WordHskLevel`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                                                                             | Result                                                               |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Q1 against seeded Postgres                                                                        | L1 497 / L2 764 = 1,261 junction rows; 1,244 distinct L1–2 words     |
| Q2 against seeded Postgres                                                                        | `Word` 10,943 · `WordHskLevel` 11,042                                |
| Q3 against seeded Postgres                                                                        | 200 ranked · 200 in L1–2 · 10 with rows at both levels (17 globally) |
| `git diff --exit-code -- content/seed/phase2/word-hsk-levels.json content/seed/phase2/words.json` | exit 0 (empty)                                                       |
| `git status --porcelain -- content/`                                                              | empty                                                                |
