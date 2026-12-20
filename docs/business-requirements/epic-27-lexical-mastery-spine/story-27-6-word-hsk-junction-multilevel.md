---
purpose: "Widen the WordHskLevel key to (wordId, hskLevel), preserve the 99 genuine multi-level tags, resolve the 50 same-level duplicates, and state the reconciliation against the syllabus"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 27.6: Word–HSK Junction: Multi-Level Tags Survive

**Last Updated:** December 15, 2026

## Description

**As the** data owner,
**I want** a word tagged at two HSK levels to keep both rows,
**So that** the corpus stops silently dropping valid tags.

## Business Value

`WordHskLevel` is keyed on `wordId` alone (`@@id([wordId])`), so a word can hold exactly one level. The source
list does not work that way: a word introduced at L1 and revisited at L3 is one word at two levels, and the
schema cannot say so.

**Measured on 2026-12-13**, which sharpens the epic's premise:

| Figure                                                | Value      |
| ----------------------------------------------------- | ---------- |
| Source entries (`content/seed/phase1/hsk-words.json`) | 11,092     |
| Distinct words                                        | 10,943     |
| Words appearing more than once                        | 139        |
| Extra rows                                            | 149        |
| — of which genuine distinct-level tags                | **99**     |
| — of which same-level duplicates (`hskNo` differs)    | **50**     |
| Distinct `(word, level)` pairs                        | **11,042** |

So the epic's "149 duplicate `wordId`s preserved as valid multi-level tags" is 50 rows too generous: 50 extras
are the same word listed twice at one level (地 at L1 twice; 干 at L1 twice; 长 at L2 twice), which is a source
defect, not a tag. The widened key yields **11,042** rows — 10,943 + 99 — and those 50 duplicates must be
resolved and recorded rather than carried.

The loss is upstream of the database: `content/seed/phase2/word-hsk-levels.json` already holds 10,943 distinct
rows, so the phase-2 generation collapses the duplicates before the seed runs. Widening the primary key
without fixing the generator would change nothing measurable — which is why this story owns both.

## Acceptance Criteria

- [x] `WordHskLevel` is keyed `@@id([wordId, hskLevel])`; the migration replaces the primary key and adds no
      column. _Verify: the migration diff shows one constraint change._
- [x] The phase-2 generator preserves a word's distinct levels and emits **11,042** junction rows, with the 50
      same-level duplicates resolved by a stated rule (one row per word per level; the retained `hskNo` chosen
      and recorded). _Verify: a generator test over a two-level fixture and over the real source count._
- [x] A word at two levels keeps both after seeding. 白 holds L1 and L3; 打 holds L1, L4 and L5. _Verify: the
      seed suite's junction case against a real database._
- [x] `WordHskLevel` holds 11,042 rows after a seed. _Verify: the seed-count verifier's updated expectation
      and a query._
- [x] The manifest entry records 11,042 with a re-derived SHA-256, and
      [`docs/guides/data/seed-pipeline.md`](../../guides/data/seed-pipeline.md)'s table agrees, **in the same
      commit** as the schema and the generator. _Verify: the seed suite's manifest case._
- [x] Seeding twice is idempotent. _Verify: the second run writes zero rows._
- [x] The reconciliation table is recorded: 11,092 entries = 10,943 distinct + 99 multi-level + 50 duplicate,
      against the syllabus's 11,000 words, with the 57-word delta assigned to epic 28. _Verify: the table
      exists in the implementation doc and the numbers reproduce from the files._
- [x] No synthetic word is added. _Verify: `Word` count is still 10,943 after the seed._

## Business Rules

1. **The key is `(wordId, hskLevel)`.** A word may hold several levels; it may not hold the same level twice.
2. **Only genuine multi-level tags are preserved.** A same-level duplicate is a source defect and is resolved,
   with the rule and the count written down.
3. **`hskVersion` records which standard a tag came from.** Do not delete a 2021 tag to make a 2025 one fit.
4. **The count verifier is the truth.** A manifest number that the verifier disagrees with is a failing build.
5. **No content is invented to reach a number.** The 57-word gap against the syllabus is a content task in
   epic 28, recorded here, not filled here.

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- **Story 27.5: HSK Counts and the Syllabus Flag** _(link to [`story-27-5-hsk-counts-and-syllabus-flag.md`](story-27-5-hsk-counts-and-syllabus-flag.md))_ (Predecessor — the count set)
- **Story 27.7: Character Rebase and the Three Seed Tags** _(link to [`story-27-7-character-rebase-and-seed-tags.md`](story-27-7-character-rebase-and-seed-tags.md))_ (Successor — shares the seed batch and the manifest)
- **Epic 28** (Successor — the 57 missing words and content above HSK 2)
- **Epic 46** (Consumer — HSK level filtering on the rebased tags)

## Implementation Status

- **Status**: Completed _(corrected 2026-12-15 from body `Planned` to match front-matter/README)_
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: 4617c063 — fix(story-27-6): keep every word-HSK level tag, not just the lowest
