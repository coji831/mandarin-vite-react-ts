---
purpose: "Implementation record for story 27.6 — the multi-level WordHskLevel key, the generator fix and the reconciliation"
status: planned
last-verified: 2026-12-13
type: story
---

# Implementation 27-6: Word–HSK Junction: Multi-Level Tags Survive

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-6-word-hsk-junction-multilevel.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-6-word-hsk-junction-multilevel.md)
> **Last Updated:** December 13, 2026
> **Status:** Planned

## Technical Scope

Widens the junction's primary key **and** fixes the generator that currently collapses the tags before the
seed runs. The measured split is the story's arithmetic.

**Files:**

- `apps/backend/prisma/schema.prisma` — update: `@@id([wordId, hskLevel])`
- `apps/backend/prisma/migrations/<ts>_word_hsk_level_composite_pk/migration.sql` — **NEW**
- `content/seed/phase2/word-hsk-levels.json` — regenerated: 11,042 rows
- `content/seed/manifest.json` — update: `entries: 11042`, re-derived SHA-256
- `apps/backend/prisma/sync-helpers.ts` — update if the mapper needs the composite key
- `apps/backend/scripts/verify/verify-seed-counts.ts` — update: expectation and the comment's arithmetic
- `docs/guides/data/seed-pipeline.md` — update: the `WordHskLevel` row
- `apps/backend/tests/integration/word-hsk-level-seed.test.ts` — **NEW**: 白 at L1+L3

## Implementation Details

Not yet implemented. The measured reconciliation:

```text
11,092 source entries
 −10,943 distinct words      = 10,943
 +    99 multi-level tags    = 11,042 junction rows
 −    50 same-level duplicates (resolved, not preserved)
     11,000 syllabus words    → 57-word delta, assigned to epic 28
```

## Architecture Integration

`content/seed/phase1/hsk-words.json` (11,092 entries, keyed on `simplified`) → the phase-2 generator →
`word-hsk-levels.json` → `mapWordHskLevels` → `syncDerived`. The collapse happens in the generator: the
phase-2 file already holds 10,943 distinct rows, so the schema change alone would move nothing.

## Technical Challenges & Solutions

None of note — not yet implemented. The same-level duplicates (地 twice at L1 with different `hskNo`; 长 twice
at L2) need a stated resolution rule and a recorded count; they are not multi-level tags.

### Doc Truth-Check

- [ ] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim)
- [ ] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [ ] Data source (static JSON vs Postgres/API) matches the backing service/repository code
- [ ] All relative markdown links resolve
- [ ] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

Planned: generator fixture test; seed junction case against a real database; verifier expectation; manifest
hash case; idempotency on a second run.
