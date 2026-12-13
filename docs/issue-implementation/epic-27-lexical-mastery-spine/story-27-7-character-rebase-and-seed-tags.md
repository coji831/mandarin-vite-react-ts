---
purpose: "Implementation record for story 27.7 — character level labels and the three indexed seed tags"
status: planned
last-verified: 2026-12-13
type: story
---

# Implementation 27-7: Character Rebase and the Three Seed Tags

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-7-character-rebase-and-seed-tags.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-7-character-rebase-and-seed-tags.md)
> **Last Updated:** December 13, 2026
> **Status:** Planned

## Technical Scope

Three indexed columns, three derived data files, and per-level character labels reconciled against the 2025
counts. No content above HSK 2, and no user-visible change.

**Files:**

- `apps/backend/prisma/schema.prisma` — update: `Character.isHskHandwritingSubset`, `Word.casualSpokenRank`, `Word.isFoundationalAnchor`, each indexed
- `apps/backend/prisma/migrations/<ts>_study_tags/migration.sql` — **NEW**
- `content/seed/phase2/character-hsk-levels.json` — regenerated: 2025 labels
- `content/seed/phase2/character-tags.json` — **NEW**: the 100 flagged glyphs with provenance
- `content/seed/phase2/word-tags.json` — **NEW**: `casualSpokenRank` (200) and `isFoundationalAnchor`
- `content/seed/manifest.json` — update: entries + SHA-256 per file
- `apps/backend/prisma/seed.ts`, `apps/backend/prisma/sync-helpers.ts` — update: the new tags
- `docs/guides/data/seed-pipeline.md` — update: rows and the `frequencyRank` derivation
- `apps/backend/tests/integration/study-tags-seed.test.ts` — **NEW**

## Implementation Details

Not yet implemented. The two derivations that must be written where the data is made:

```text
casualSpokenRank       = rank of Word.frequencyRank, top 200 only — derived, NOT measured spoken frequency
isHskHandwritingSubset = the syllabus's characters (writing) list, L1–2 (100); full list 1,200
```

## Architecture Integration

Stroke vectors are **not** in the repo: `CharacterStroke`/`useHanziWriter` fetch
`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/<glyph>.json` at runtime. `content/seed/phase1/unihan-strokes.json`
holds glyph → stroke count only. The seed's "resolvable stroke reference" therefore means the glyph resolves
in the stroke-data source; the check must be offline (a vendored list or a manifest) or the AC must say it is
not.

## Technical Challenges & Solutions

None of note — not yet implemented. The open risk is the exact 100: the syllabus text is image-only, so a
derived 100 (L1–2 by `frequencyRank`) must be labelled derived in both the data file and the guide, and AC4
amended if the transcription proves impossible.

### Doc Truth-Check

- [ ] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim)
- [ ] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [ ] Data source (static JSON vs Postgres/API) matches the backing service/repository code
- [ ] All relative markdown links resolve
- [ ] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

Planned: exactly-100 assertion and the outside-list zero; dangling-glyph failure; 200-bound and monotonicity;
foundational-anchor count; manifest cases; `check:page-inventory` unchanged.
