---
purpose: "Implementation record for story 28.4 — the 100-character writing subset with its verbatim cited source, the quoted 28.3 parent definition, the unchanged guard test and the Epic 36 deferrals"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 28-4: The 100-Character Writing Subset and Its Cited Source

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-4-writing-subset-source.md`](../../business-requirements/epic-28-hsk-dataset/story-28-4-writing-subset-source.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed
> **Key Commit:** `f0318df0` — docs(story-28-4): cite writing subset source and count

## Technical Scope

Artifact-only record — no code, content or schema change. The 100-character writing subset is already
flagged in the seeded `Character` table; this story records the source cited in the artifact word-for-word
from `content/seed/phase2/character-tags.json`, quotes the parent-set definition from 28.3, confirms the
existing guard test is green, and names Epic 36 for the transcription and the remaining 1,100 writing
characters. This doc is the committed record; the raw outputs live in the gitignored
`verification-artifacts/epic-28-hsk-dataset.md` §28.4.

**Files:** none — artifact-only; this implementation doc is the committed record.

## Implementation Details

### Q1 — writing-subset flag count, uniqueness, L1–2 membership

Run against the seeded Postgres database via a one-off Prisma `$queryRawUnsafe` script (deleted after the
run):

```sql
SELECT COUNT(*)::int AS "flagged",
       COUNT(DISTINCT c."id")::int AS "distinctFlagged",
       COUNT(*) FILTER (WHERE COALESCE(chl."hskLevel", c."hskLevel") IN (1, 2))::int AS "flaggedL12"
FROM "Character" c
LEFT JOIN "CharacterHskLevel" chl ON chl."characterId" = c."id"
WHERE c."isHskHandwritingSubset" = true;
```

Result: `flagged = 100`, `distinctFlagged = 100`, `flaggedL12 = 100`.

### Q2 — flagged level split

```sql
SELECT COALESCE(chl."hskLevel", c."hskLevel") AS "level", COUNT(DISTINCT c."id")::int AS "flaggedCharacters"
FROM "Character" c
LEFT JOIN "CharacterHskLevel" chl ON chl."characterId" = c."id"
WHERE c."isHskHandwritingSubset" = true
GROUP BY COALESCE(chl."hskLevel", c."hskLevel")
ORDER BY "level";
```

Result: L1 **72**, L2 **28** (72 + 28 = 100). Grouped on `Character.hskLevel` alone the split is also
72 / 28. `CharacterHskLevel` is keyed by `@@id([characterId])` (`schema.prisma:527-535`), so the join
cannot multiply rows.

### Recorded source (verbatim from `character-tags.json` `derivedFrom`)

> "DERIVED, not official: the 2025 syllabus publishes a characters (writing) list whose L1-2 total is 100,
> but its contents sit in an image-only PDF that was not transcribed. This set is the L1-2 characters
> ordered by frequencyRank (ascending, nulls last), first 100. Relabel it from the syllabus list when that
> list is transcribed (epic 36)."

Quoted word-for-word — the file uses ASCII `L1-2`, so this record keeps it rather than normalising it.
The derived set is not presented as the official syllabus list.

### Parent-set definition (quoted verbatim from 28.3)

> "A recognition character at HSK 1–2 is a `CharacterHskLevel` row at level 1 or 2 (`Character.hskLevel`
> mirrors it); there is no recognition flag and none is added."

### Guard test (unchanged, green)

`npm run test:integration --workspace=@mandarin/backend -- tests/integration/study-tags-seed.test.ts --run`
— **Test Files 1 passed (1), Tests 4 passed (4)**, exit 0.

- `study-tags-seed.test.ts:59-67` — "flags exactly 100 HSK 1-2 characters with a stated derivation"
  (`toHaveLength(100)`, `Set.size === 100`, every flagged id L1/L2, `derivedFrom` matches `/DERIVED/`).
- `study-tags-seed.test.ts:69-77` — "derives the subset from frequencyRank within L1-2, not by arbitrary
  ids".

The seed-facing writer is `applyStudyTags` (`apps/backend/prisma/sync-helpers.ts:1438-1521`): validates
100/200/100 and every character L1–2 before writing 100 flags in the same transaction.

### No-change evidence

- `git diff --exit-code -- content/seed/phase2/character-tags.json` → exit 0 (empty); no character entered
  or left the set.
- `git diff --exit-code -- apps/backend/tests/integration/study-tags-seed.test.ts` → exit 0 (test
  unchanged).
- `git diff --exit-code -- apps/backend/prisma/schema.prisma` → exit 0 (no new column/table).

### Deferrals

| Item                                              | Receiver                                                             |
| ------------------------------------------------- | -------------------------------------------------------------------- |
| The syllabus writing-list transcription (the 100) | Epic 36 — `character-tags.json`'s `derivedFrom` line names it        |
| Remaining 1,100 writing characters                | Epic 36 — writing surface scope (relabel-from-syllabus and the rest) |

## Architecture Integration

`content/seed/phase2/character-tags.json` feeds `applyStudyTags` (`sync-helpers.ts:1438`) through seed
step 34 (`seed.ts:587-595`), which sets `Character.isHskHandwritingSubset` (schema `:242`, index `:270`).
The guard test is file-level and reads the source JSONs only. Story 28.10 (seed-count gate) asserts the
100; Epic 36 consumes the transcription and the remaining writing characters.

```
character-tags.json (100 ids + derivedFrom) → applyStudyTags → Character.isHskHandwritingSubset (100 flags)
            ↓ guarded by                              ↓ consumed by
study-tags-seed.test.ts:59-77                 Story 28.10 seed-count gate · Epic 36 writing surface
```

## Technical Challenges & Solutions

None of note.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no endpoints touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — none touched; writer and test verified at `prisma/sync-helpers.ts` and `tests/integration/study-tags-seed.test.ts`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `Character.isHskHandwritingSubset` seeded from `content/seed/phase2/character-tags.json`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                                                            | Result                                                       |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Q1 against seeded Postgres                                                       | `flagged = 100`, `distinctFlagged = 100`, `flaggedL12 = 100` |
| Q2 flagged level split                                                           | L1 72 · L2 28 = 100 (same on `Character.hskLevel`)           |
| Guard test `study-tags-seed.test.ts`                                             | 4 passed (4), exit 0                                         |
| `git diff --exit-code -- content/seed/phase2/character-tags.json`                | exit 0 (empty)                                               |
| `git diff --exit-code -- apps/backend/tests/integration/study-tags-seed.test.ts` | exit 0 (empty)                                               |
| `git diff --exit-code -- apps/backend/prisma/schema.prisma`                      | exit 0 (empty)                                               |
