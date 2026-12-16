---
purpose: "Story 28.4 — keep the 100 writing-subset flags at exactly 100 L1–L2 characters and record the source of the list in the verification artifact"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 28.4: The 100-Character Writing Subset and Its Cited Source

**Last Updated:** December 15, 2026

## Description

**As the** compliance owner,
**I want** the 100 writing-subset characters recorded with the source they came from,
**So that** the flag is defensible and not merely internally consistent.

## Business Value

This is the one epic AC whose flag half is already satisfied. Measured on 2026-12-14:
`Character.isHskHandwritingSubset` (`apps/backend/prisma/schema.prisma:242`, indexed at `:270`) is set
for **exactly 100** characters, all of them L1–L2, seeded from `content/seed/phase2/character-tags.json`
through the tag writer (`apps/backend/prisma/sync-helpers.ts:1438-1521`, casual-rank block `:1503-1511`), and guarded by
`apps/backend/tests/integration/study-tags-seed.test.ts:59-67` (count, uniqueness, level membership) and
`:69-77` (the set equals the top 100 L1–L2 characters by `frequencyRank`).

What is missing is what AC2 actually asks for: **the source cited in the artifact**. The data file is
already honest about it — its `derivedFrom` line states that the 2025 syllabus publishes a
_characters (writing)_ list whose L1–2 total is 100, that the contents sit in an image-only PDF that was
never transcribed, and that the set is the L1–2 characters ordered by `frequencyRank`, first 100, to be
relabelled when the list is transcribed. That sentence belongs in the verification artifact, where the
next auditor will look, not only in a JSON field.

## Acceptance Criteria

- [x] The verification artifact states the source of the 100 in one of two forms: the syllabus table (if
      a transcription exists at the time of writing), or "derived, not transcribed" with the derivation
      rule and the receiving epic. _Verify: the artifact's section on the writing subset; the wording
      matches `character-tags.json`'s `derivedFrom` line rather than paraphrasing it._
      _Verified: artifact §28.4 and implementation doc quote `character-tags.json`'s `derivedFrom` word-for-word ("DERIVED, not official: the 2025 syllabus publishes a characters (writing) list whose L1-2 total is 100, but its contents sit in an image-only PDF that was not transcribed. This set is the L1-2 characters ordered by frequencyRank (ascending, nulls last), first 100. Relabel it from the syllabus list when that list is transcribed (epic 36)."); Q1 confirms 100 L1–2 flags._
- [x] The count stays exactly 100, unique, and all rows stay L1–L2. _Verify: the existing guard test
      passes unchanged; the seed writes 100 flags._
      _Verified: Q1 returned `100 | 100 | 100`; guard test `study-tags-seed.test.ts:59-67` passed unchanged (4 passed, 4) and `applyStudyTags` writes 100 flags after validating size/uniqueness/L1–2._
- [x] No character enters or leaves the set in this story unless a transcription is produced; if one is,
      the change is a data-file edit carrying the source in the same commit. _Verify: a diff of
      `character-tags.json` is empty, or carries both the ids and the new source line._
      _Verified: `git diff --exit-code -- content/seed/phase2/character-tags.json` exited 0 (empty diff); no transcription produced, no id changed._
- [x] The definition of the parent set is quoted from 28.3, so the subset cannot be described against a
      different recognition definition. _Verify: the artifact quotes 28.3's sentence._
      _Verified: artifact §28.4 and implementation doc quote 28.3's definition verbatim ("A recognition character at HSK 1–2 is a `CharacterHskLevel` row at level 1 or 2 (`Character.hskLevel` mirrors it); there is no recognition flag and none is added.")._
- [x] The consumer is named with its scope: epic 36 owns the remaining 1,100 writing characters and the
      relabel-from-syllabus task. _Verify: the artifact's deferral table carries both rows._
      _Verified: artifact §28.4 deferral table carries both rows — "The syllabus writing-list transcription (the 100) → Epic 36" and "Remaining 1,100 writing characters → Epic 36"._

## Business Rules

1. **Derived must be labelled derived.** A derived set presented as the official list is the failure this
   AC exists to prevent.
2. **Exactly 100 is a closed set.** A 99th or 101st flag is a failing guard test, not a judgement call.
3. **No new column.** The flag exists and is indexed; this story changes documentation, not schema.
4. **D1–D6 are settled; this story's open item is a citation.** Its parent-set definition is fixed at D2's
   floor (≥371 over the 599 labelled characters) and must quote whatever 28.3 records, so it still lands
   after 28.3.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.3: Recognition-Character Scope** _(link to [`story-28-3-recognition-character-scope.md`](story-28-3-recognition-character-scope.md))_ (Predecessor — the parent set)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Consumer — asserts the 100)
- **Epic 36** (Consumer — the writing surface, and the receiver of the transcription task)

## As-built outcome (2026-12-14)

Measured against the seeded Postgres database on branch `epic-28-hsk-dataset`:

- Q1 `Character.isHskHandwritingSubset = true`: **100 flagged · 100 distinct · 100 L1–2**; Q2 split
  **L1 72 · L2 28** (same on `Character.hskLevel`).
- Source recorded verbatim from `content/seed/phase2/character-tags.json` `derivedFrom`: the 2025 syllabus
  characters (writing) list totals 100 at L1–2 but sits in an image-only PDF that was not transcribed;
  the set is the first 100 L1–2 characters by `frequencyRank` (ascending, nulls last), to be relabelled
  from the syllabus list when transcribed (epic 36).
- Parent-set definition quoted from 28.3 verbatim.
- Guard test `study-tags-seed.test.ts` **4 passed (4)** unchanged; `character-tags.json` diff empty.
- Deferrals: syllabus writing-list transcription → **Epic 36**; remaining 1,100 writing characters →
  **Epic 36**.

## Implementation Status

- **Status**: completed
- **PR**: #70
- **Merge Date**: 2026-12-14
- **Key Commit**: `1447f32a` — docs(story-28-4): cite writing subset source and count
