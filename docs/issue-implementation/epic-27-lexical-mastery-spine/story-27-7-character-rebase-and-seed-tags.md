---
purpose: "Implementation record for story 27.7 — the three study tags (applied, derived) and the character-label reconciliation"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 27-7: Character Rebase and the Three Seed Tags

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-7-character-rebase-and-seed-tags.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-7-character-rebase-and-seed-tags.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed — closed with Epic 27 (2026-12-13). Preserved history (superseded; corrected 2026-12-15): "In Progress — tags built and applied; character relabelling carried forward (see below)". Scope-moved clauses (BR 27-7 AC1/AC3/AC4 list transcription) → Epic 36 (recorded 2026-12-15).

## Technical Scope

Three indexed columns, two derived data files, one seed step that validates before writing, and a measured
reconciliation of the character labels.

**Files:**

- `apps/backend/prisma/schema.prisma` — update: `Character.isHskHandwritingSubset`, `Word.casualSpokenRank`, `Word.isFoundationalAnchor` (+ three indexes)
- `apps/backend/prisma/migrations/20261213234000_add_study_tags/migration.sql` — **NEW**
- `content/seed/phase2/character-tags.json` — **NEW**: 100 character ids + `derivedFrom`
- `content/seed/phase2/word-tags.json` — **NEW**: 200 ranks + 100 anchors + `derivedFrom`
- `content/seed/manifest.json` — update: both files with counts + SHA-256
- `apps/backend/prisma/sync-helpers.ts` — update: `applyStudyTags` (validate, then clear + flag atomically)
- `apps/backend/prisma/seed.ts` — update: step 34, loads the two files
- `docs/guides/data/seed-pipeline.md` — update: step row and the derivation note
- `apps/backend/tests/integration/study-tags-seed.test.ts` — **NEW**: derivation guard (files only)

## Implementation Details

The two derivations are stated in the data files themselves, so a reader cannot mistake them for
measurements:

```text
character-tags.json  isHskHandwritingSubset = HSK 1-2 characters ordered by frequencyRank, first 100
word-tags.json       casualSpokenRank       = words ordered by frequencyRank, ranks 1..200
                     isFoundationalAnchor   = the first 100 of that same ordering
```

`applyStudyTags` validates before writing — 100/200/100, every id present, no flagged character outside
HSK 1–2 — then clears and re-flags inside one transaction. The rank write is a single `UPDATE … FROM (VALUES …)`
rather than 200 round trips.

**Measured in the database after the seed:** 100 handwriting flags with **0** outside L1–2, 200 ranked words,
100 anchors, `casualSpokenRank = 1` → `w_00001` (`frequencyRank` 1).

## Character labels — reconciled, not relabelled

Measured `content/seed/phase2/character-hsk-levels.json`:

| Figure                              | Value                                                          |
| ----------------------------------- | -------------------------------------------------------------- |
| Labelled characters                 | **2,971**                                                      |
| Syllabus recognition ceiling (2025) | **3,088**                                                      |
| Gap                                 | **117**                                                        |
| Distribution                        | L1 300 · L2 299 · L3 300 · L4 301 · L5 300 · L6 300 · L7 1,171 |

The corpus cannot be relabelled to the 2025 per-level counts from the tree: the syllabus character list lives
in the image-only PDF that was not transcribed, and the current labels are the 2021-derived unique set (2,971 —
the "official" claim the research already rejected). Relabelling therefore carries forward to **epic 36**
(writing surface, which needs the same list) with content completion in **epic 28**; the gap is recorded here
so neither has to rediscover it.

## Architecture Integration

`seed.ts` step 34 runs after `Character`, `Word` and `WordHskLevel`, so every id it validates already exists.
The columns are additive with defaults, so a run before this story's seed leaves every row `false`/`null`
rather than failing.

## Technical Challenges & Solutions

```
Problem: a 103k-row characters.json must not be rewritten to carry 100 flags, and 10,943 word rows must not be
rewritten to carry 200 ranks.
Solution: keep the curated sets in two small files and apply them as a validated post-step; the seed's bulk
character path never touches the new column, so the flags survive a character re-sync.
```

```
Problem: the AC asked for labels that reconcile with the 2025 counts.
Solution: measured and recorded instead of faked — 2,971 labelled vs 3,088 ceiling, with the gap assigned to
epic 36/28. Relabelling without the syllabus list would invent level assignments.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — JSON → `Character` / `Word` columns
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                  | Result                                                                  |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `study-tags-seed.test.ts` (files only) | derivation pinned: 100 L1–2 by rank, ranks 1..200, anchors = first 100  |
| `word-hsk-level-seed.test.ts`          | still green (7 tests across both files)                                 |
| `npx tsx prisma/seed.ts`               | step 34 reports 100 / 200 / 100                                         |
| DB read                                | `{handwriting:100, outsideL12:0, ranked:200, anchors:100, top:w_00001}` |
| `npm run build`                        | exit 0                                                                  |
| `npm run lint`                         | 0 errors                                                                |
