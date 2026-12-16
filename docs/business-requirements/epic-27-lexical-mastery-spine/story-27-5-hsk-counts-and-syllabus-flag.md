---
purpose: "Rewrite the HSK count utility as new/cumulative pairs over the 2025 syllabus and the 2021 draft, selected by a named HSK_SYLLABUS flag"
status: completed
last-verified: 2026-12-16
type: story
---

# Story 27.5: HSK Counts and the Syllabus Flag

**Last Updated:** December 15, 2026

> **Premise correction (recorded 2026-12-16, S-13).** The environment-only `HSK_SYLLABUS` flag has
> **no runtime consumer**; the runtime syllabus source of truth is the per-learner
> `PhaseGate.syllabusPreference` (`"2025"` only, Q3), which Epic 46 reads via
> `GET /v1/progression/phase-gate`. AC7's "consumer: epic 46" is satisfied by Epic 46 consuming that
> per-learner preference — the flag stays a module-load constant/default.

## Description

**As the** product,
**I want** the count utility to return the 2025 syllabus's numbers under a named flag,
**So that** every label is either right for the syllabus we claim or explicitly labelled otherwise.

## Business Value

`packages/shared-constants/src/hsk-word-counts.js` is wrong in two independent ways, and each one hides the
other:

1. **The values are the 2021 draft**, not the 2025 syllabus: 500 / 1,272 / 2,245 / 3,245 / 4,316 / 5,456 words
   (chars 300 / 600 / 900 / 1,200 / 1,500 / 1,800). The 2025 syllabus is 300 / 500 / 1,000 / 2,000 / 3,600 /
   5,400 words and 246 / 371 / 655 / 1,096 / 1,527 / 1,940 / 3,088 recognition characters.
2. **The helper double-sums.** Those values are cumulative, but `getCumulativeWordCount` adds them as if they
   were per-level: it returns **17,034** at L6 where the file's own comment says 5,456 (characters: 6,300 vs
   1,800).

The bug exists because one array served as both "per-level" and "cumulative". Two named columns per band make
the mistake unexpressible rather than merely commented. The flag exists because the shipped corpus is
2021-derived while the product will claim the 2025 syllabus: a silent relabel would mislabel rows that are
genuinely 2021-tagged, so the standard is selected by name.

The utility is exported from the barrel and **consumed nowhere in `apps/` today**. This story must either name
the consumer it serves or record "constant only, consumed by epic 46" — an unread configuration with no
stated reader is how a flag becomes dead weight.

The primary syllabus is image-only. This story records the primary-source attempt and its outcome; it does not
claim the PDF was read.

## Acceptance Criteria

- [x] The count module declares, per band 1–9 (7–9 as one band unless the syllabus separates them), **new** and
      **cumulative** counts for words and for recognition characters, plus cumulative **writing** characters.
      _Verify: a unit test asserting every band against the table in the epic BR._
- [x] `getCumulativeWordCount(6) === 5400` and `(9) === 11000`; `getCumulativeCharCount(6) === 1940` and
      `(9) === 3088`; writing characters return `0 / 100 / 250 / 400 / 550 / 700 / 1200`. _Verify: one test per
      band; no path sums a cumulative value._
- [x] The 2021-draft set remains available and named, and the current corpus's level tags are documented as
      2021-derived until story 27.6 relabels them. _Verify: both sets exported; a doc line states which one the
      corpus means today._
- [x] `HSK_SYLLABUS` is resolved once from configuration at module load, defaults to the 2025 syllabus, and
      fails fast on an unknown value. _Verify: tests for the default and the invalid value._
- [x] Every new export appears in `packages/shared-constants/src/index.js` **and** `src/index.d.ts`.
      _Verify: a type-level or import test that consumes each export._
- [x] The primary-source check is recorded in the implementation doc as an outcome: resolved (with the figure
      source) or unresolved (with the secondary source and its arithmetic). _Verify: the doc line exists._
- [x] The flag's consumer is named, or "constant only, consumed by epic 46" is recorded. _Verify: the same doc
      line exists; the story does not close without one of the two._

## Business Rules

1. **New and cumulative are different fields.** No code path derives one by summing the other.
2. **The standard is named, never implied.** `2025` and `2021-draft` are the two values; there is no "current"
   alias.
3. **Cumulative characters are recognition characters** unless a field says writing.
4. **The 2025 L1–6 cumulative word labels are 300 / 500 / 1,000 / 2,000 / 3,600 / 5,400.** These are the
   labels N3 and the reader ratios use.
5. **"2025-syllabus aligned" is the only marketing phrasing.** There is no further revision; "2026" is a
   rollout date, never a syllabus name.

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- **Story 27.6: Word–HSK Junction: Multi-Level Tags Survive** _(link to [`story-27-6-word-hsk-junction-multilevel.md`](story-27-6-word-hsk-junction-multilevel.md))_ (Successor — relabels the corpus against these counts)
- **Story 27.7: Character Rebase and the Three Seed Tags** _(link to [`story-27-7-character-rebase-and-seed-tags.md`](story-27-7-character-rebase-and-seed-tags.md))_ (Successor — the character labels)
- **Epic 46** (Consumer — HSK exam-prep framing on the rebased counts)
- **Epic 28** (Successor — content above HSK 2)

## Implementation Status

- **Status**: Completed _(corrected 2026-12-15 from body `Planned` to match front-matter/README)_
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: 8be60418 — feat(story-27-5): report HSK counts from a named syllabus
