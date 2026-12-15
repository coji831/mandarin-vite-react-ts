---
purpose: "Implementation record for story 27.6 — the (wordId, hskLevel) key, the generator fix and the 11,042-row reconciliation"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 27-6: Word–HSK Junction: Multi-Level Tags Survive

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-6-word-hsk-junction-multilevel.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-6-word-hsk-junction-multilevel.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed — closed with Epic 27 (2026-12-13). Preserved history (superseded; corrected 2026-12-15): "In Progress — built on `epic-27-lexical-mastery-spine`, migration applied, seed run, awaiting the commit gate".

## Technical Scope

Two changes had to happen together. The schema key widens to the pair, **and** the generator stops emitting only
the lowest level — the phase-2 file already held 10,943 rows, so the schema change alone would have moved
nothing measurable.

**Files:**

- `apps/backend/prisma/schema.prisma` — update: `@@id([wordId, hskLevel])`
- `apps/backend/prisma/migrations/20261213232000_word_hsk_level_composite_pk/migration.sql` — **NEW**
- `apps/backend/scripts/enrich/build-word-entries.ts` — update: emit one row per `(simplified, level)` instead of `Math.min(...levels)`
- `content/seed/phase2/word-hsk-levels.json` — regenerated: 11,042 rows (SHA-256 `0b4d2165…`)
- `content/seed/manifest.json` — update: `entries: 11042` + the new hash
- `apps/backend/scripts/verify/verify-seed-counts.ts` — update: expectation 11,042 and the arithmetic comment
- `docs/guides/data/seed-pipeline.md` — update: the `WordHskLevel` rows (step table + summary table)
- `apps/backend/tests/integration/word-hsk-level-seed.test.ts` — **NEW**: data-only guard (no DB)

## Implementation Details

```ts
for (const [simplified, levels] of hskLevelsBySimplified) {
  const word = simplifiedWordMap.get(simplified);
  if (!word) continue;
  for (const hskLevel of Array.from(levels).sort((a, b) => a - b)) {
    wordHskLevels.push({ wordId: word.id, hskLevel });
  }
}
```

Measured reconciliation (reproduces from the two content files):

```text
11,092 source entries (phase1/hsk-words.json)
 −10,943 distinct words        = 10,943
 +    99 multi-level tags      = 11,042 junction rows
 −    50 same-level duplicates (地 twice at L1 et al.) collapse under the pair key
     11,000 syllabus words     → 57-word delta, assigned to epic 28
```

`WordHskLevel.hskVersion` stays optional and untouched; a 2021 tag is not deleted to make a 2025 one fit.

## Architecture Integration

`content/seed/phase1/hsk-words.json` → `build-word-entries.ts` → `content/seed/phase2/word-hsk-levels.json` →
`mapWordHskLevels` (1:1, unchanged) → `syncDerived` → `WordHskLevel`. The seed's derived rebuild writes 11,042
rows; the count verifier and the manifest agree in the same commit.

## Technical Challenges & Solutions

```
Problem: widening the key alone changes nothing, because the generator already dropped the tags.
Solution: fix the generator and regenerate the file in the same change; the data guard asserts 11,042 pairs and
that 白 (w_00006) keeps L1 + L3 both in the file and (after seeding) in the database.
```

`verify-seed-counts` now expects 11,042 and passes it. Its `User` expectation still reports 12 vs 2 on this dev
database — pre-existing dev accounts, unrelated to this change and not touched here.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — JSON → `WordHskLevel`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                     | Result                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------- |
| `word-hsk-level-seed.test.ts` (data only) | 3/3 pass — 11,042 unique pairs, 白 keeps [1,3], every word tagged 1–9                 |
| `npx prisma migrate deploy`               | `20261213232000_word_hsk_level_composite_pk` applied                                  |
| `npx tsx prisma/seed.ts`                  | completed; derived rebuild wrote the junction                                         |
| `verify-seed-counts.ts`                   | `WordHskLevel 11042 ✅` (all other counts match except the pre-existing `User` drift) |
| DB read                                   | `w_00006` → levels `1,3`                                                              |
| `npm run build`                           | exit 0                                                                                |
| `npm run lint`                            | 0 errors                                                                              |
