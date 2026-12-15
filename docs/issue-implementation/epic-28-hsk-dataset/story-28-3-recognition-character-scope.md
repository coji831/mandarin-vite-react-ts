---
purpose: "Implementation record for story 28.3 — the recognition-character set defined from CharacterHskLevel labels, the ≥371 floor over 599 labelled L1–2 characters, and the 117-character shortfall"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 28-3: Recognition-Character Scope: 371 or 599

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-3-recognition-character-scope.md`](../../business-requirements/epic-28-hsk-dataset/story-28-3-recognition-character-scope.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed
> **Key Commit:** `73ca85f5` — docs(story-28-3): record recognition character scope and floor

## Technical Scope

Artifact-only record — no code, content or schema change. The recognition character at HSK 1–2 is defined
from the labels the tree already carries, the syllabus figure and the corpus state are recorded as a pair,
and the shortfall is restated with its receiver. This doc is the committed record; the raw query outputs
live in the gitignored `verification-artifacts/epic-28-hsk-dataset.md` §28.3.

**Files:** none — artifact-only; this implementation doc is the committed record.

## Implementation Details

### Q1 — per-level character labels (before and after)

Run against the seeded Postgres database via a one-off Prisma `$queryRawUnsafe` script (deleted after the
run). No write was issued, so the before and after runs return the same rows:

```sql
SELECT "hskLevel", COUNT(*)::int AS "labels"
FROM "CharacterHskLevel"
GROUP BY "hskLevel"
ORDER BY "hskLevel";

SELECT COUNT(*)::int AS "totalLabels" FROM "CharacterHskLevel";
```

| hskLevel | labels |
| -------- | ------ |
| 1        | 300    |
| 2        | 299    |
| 3        | 300    |
| 4        | 301    |
| 5        | 300    |
| 6        | 300    |
| 7        | 1,171  |

`totalLabels = 2,971`; L1–2 = **599** (300 L1 + 299 L2). Before and after outputs: identical.

### Q2 — character corpus count

```sql
SELECT COUNT(*)::int AS "characterRows" FROM "Character";
```

Result: `characterRows = 103,006` (unchanged).

### Definition (quoted verbatim by 28.4)

> "A recognition character at HSK 1–2 is a `CharacterHskLevel` row at level 1 or 2 (`Character.hskLevel`
> mirrors it); there is no recognition flag and none is added."

`CharacterHskLevel` is model at `apps/backend/prisma/schema.prisma:527` (`@@id([characterId])`), and
`Character` carries the mirrored `hskLevel` inside the model at `:227`. No recognition column, flag or
table was added; `git diff --exit-code -- apps/backend/prisma/schema.prisma` exited 0.

### Size pair and coverage floor

**Syllabus 371 (2025 cumulative L2 recognition) vs corpus 599 labelled L1–2 (300 + 299).**

`371` is the 2025 syllabus's cumulative L2 recognition figure
(`packages/shared-constants/src/hsk-word-counts.js:36`). D2 (owner, 2026-12-14) settled the requirement as
a **coverage floor of ≥371**, asserted over the **599** labelled L1–2 characters — no pruning of the 228
extra real labels and no synthetic characters for the 117 gap.

### `frequencyRank` derivation

`Character.frequencyRank` is derived from **per-character word counts** (characters sorted by how many
words contain them, rank 1–N), not corpus text frequency —
`apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`.

### Deferred shortfall

| Item                                              | Receiver                           |
| ------------------------------------------------- | ---------------------------------- |
| 117-character shortfall against the 3,088 ceiling | EXP-01 — post-v1 content expansion |

## Architecture Integration

The record reads the seeded `CharacterHskLevel` and `Character` tables that Epic 27's character-label
reconciliation populated. It defines the recognition set and floor that Story 28.4 (writing subset parent
set) and Story 28.10 (seed-count gate) consume. No new table, column or runtime path is introduced.

```
CharacterHskLevel labels (2,971; L1–2 = 599) → recognition set definition + ≥371 floor (D2)
            ↓ consumed by
Story 28.4 (writing subset parent set) · Story 28.10 (seed-count gate)
```

## Technical Challenges & Solutions

None of note.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no endpoints touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — none touched
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `CharacterHskLevel` / `Character` rows seeded from phase-2 JSON
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                                                                                       | Result                                                                 |
| ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Q1 before against seeded Postgres                                                                           | L1 300 · L2 299 · L3 300 · L4 301 · L5 300 · L6 300 · L7 1,171 (2,971) |
| Q1 after against seeded Postgres (no write issued)                                                          | identical to before; L1–2 = 599                                        |
| Q2 against seeded Postgres                                                                                  | `Character` = 103,006                                                  |
| `git diff --exit-code -- apps/backend/prisma/schema.prisma`                                                 | exit 0 (no recognition column added)                                   |
| `git diff --exit-code -- content/seed/phase2/character-hsk-levels.json content/seed/phase2/characters.json` | exit 0 (no labels pruned or added)                                     |
