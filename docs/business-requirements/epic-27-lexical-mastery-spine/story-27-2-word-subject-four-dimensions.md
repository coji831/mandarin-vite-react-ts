---
purpose: "Declare word as a first-class SRS subject and the four skill dimensions as a closed set, with a write path that keeps the dimensions independent"
status: completed
last-verified: 2026-12-13
type: story
---

# Story 27.2: Word as a Subject and the Four-Dimension Set

**Last Updated:** December 13, 2026

## Description

**As a** learner,
**I want** my recognition of a word tracked separately from my recall of it aloud, its handwriting and its
grammar use,
**So that** progress in one skill is never erased by practising another.

## Business Value

Widening the key is useless until something writes through it. This story declares the contract: `"word"` is
a first-class item type whose identity is `Word.id`, and the dimension set is **closed** — `audio_spoken`,
`digital_recognition`, `handwriting`, `grammar_usage`. A closed set is what makes "add a fifth dimension"
a deliberate schema change rather than a typo that silently creates a new schedule.

The epic explicitly rejects a second lexical table. The pack's own R-01/R-06 risks are what a parallel
`LanguageItem` would create: two places for pinyin, meaning and HSK level to drift, and a second set of joins
for every surface that reads a word. `Word` is already the canonical row the word hub, the readers and the
quiz banks read, so `itemType: "word"` with `itemId = Word.id` attaches mastery to the row that already
exists.

Rows appear **only as a dimension is studied**. Fanning out four rows when a word is first seen would encode
a claim about the learner (that they have four schedules) that nothing measured.

## Acceptance Criteria

- [x] `SKILL_DIMENSIONS` is declared once, frozen, and exported from `packages/shared-constants` in both
      `src/index.js` and `src/index.d.ts`; its members are exactly `audio_spoken`, `digital_recognition`,
      `handwriting`, `grammar_usage`. _Verify: a unit test asserts the set and its frozen-ness; the barrel
      exports both names._
- [x] `"word"` is accepted as an `itemType` by the review service and appears in the schema's item-type
      comment and in the review queue's type list. _Verify: a service test that reads and writes a word item._
- [x] Writing one dimension does not change another dimension's row. After rating `audio_spoken` for
      `(user, "word", wordId)`, the `digital_recognition` row's `studyCount`, `intervalDays` and `nextReview`
      are unchanged. _Verify: a DB-backed integration test that creates all four rows, rates one, and
      re-reads the other three field by field._
- [x] All four rows coexist for one `(userId, "word", wordId)`. _Verify: the same integration test asserts
      four distinct rows by dimension._
- [x] A dimension value outside the closed set is rejected at the service boundary with the project's
      standard error shape, never stored. _Verify: a negative test per unknown value._
- [x] No eager fan-out: reading a word that has one studied dimension returns one row. _Verify: a test that
      asserts the row count after a first rating is 1._
- [x] No second lexical table is introduced. _Verify: the migration adds no table._

## Business Rules

1. **The set is closed.** Four names, exact strings, declared once. A fifth dimension is a schema decision,
   not a string literal at a call site.
2. **A word's identity is `Word.id`.** No `LanguageItem`, no per-feature word id.
3. **Absence means unstudied.** Never create a dimension row before it is practised.
4. **Dimensions are independent.** A rating touches exactly one row.
5. **Existing item types are unchanged.** `pinyin-syllable`, `tone-syllable`, `radical` and `character-radical`
   keep their current behaviour and their `null` dimension.

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- **Story 27.1: SRS Skill Dimension Migration** _(link to [`story-27-1-srs-skill-dimension-migration.md`](story-27-1-srs-skill-dimension-migration.md))_ (Predecessor — the widened key)
- **Story 27.4: Character Progress: One Writer and a Parity Proof** _(link to [`story-27-4-character-progress-single-writer.md`](story-27-4-character-progress-single-writer.md))_ (Successor — the recognition dimension writes the projection)
- **Story 27.8: Reader Known-Word Re-Point** _(link to [`story-27-8-reader-known-word-repoint.md`](story-27-8-reader-known-word-repoint.md))_ (Consumer — queries the recognition dimension)
- **Epic 35 / Epic 38** (Successors — compose queues from the dimensions)

## Implementation Status

- **Status**: Completed
- **Branch**: `epic-27-lexical-mastery-spine`
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: 125aefa1 — feat(story-27-2): make a word a four-dimension SRS subject
