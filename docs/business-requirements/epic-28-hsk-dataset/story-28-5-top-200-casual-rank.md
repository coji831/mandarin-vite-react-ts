---
purpose: "Story 28.5 — prove the Top 200 casual ranks are dense, unique and derived, measured on the seeded table rather than on the data file"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 28.5: Top 200 Casual Rank Without Gap or Duplicate

**Last Updated:** December 14, 2026

## Description

**As the** loop epics,
**I want** the 200 ranks dense and unique in the seeded table,
**So that** "the top N" is addressable without consulting a data file.

## Business Value

`Word.casualSpokenRank` (`apps/backend/prisma/schema.prisma:459`, indexed at `:475`) is populated for
exactly 200 words, seeded from `content/seed/phase2/word-tags.json` by the tag writer
(`apps/backend/prisma/sync-helpers.ts:1488-1496`). The data file is explicit that this is **derived,
not measured**: its `derivedFrom` line says the rank is the `frequencyRank` ordering and names epics 35
and 38 as the consumers who may replace it with a measured spoken ranking.

The invariant is already asserted **at the source-file level**: `study-tags-seed.test.ts:79-87`
recomputes the expected rank list from `frequencyRank` and asserts equality, which forces density
(ranks 1..200) and uniqueness (one word per rank) by construction. What no check asserts is the **seeded
table** — whether the writer actually produced those 200 non-null ranks, and whether a later seed or a
manual edit left a gap. That is this story's work, and it is what makes "top 200" a database fact rather
than a file fact.

## Acceptance Criteria

- [ ] A query over the seeded table asserts all four rank invariants: 200 rows with a non-null
      `casualSpokenRank`, minimum rank 1, maximum rank 200, and 200 distinct ranks. _Verify: the query
      text and its result are recorded in the verification artifact; the query is run against a seeded
      database, not against `word-tags.json`._
- [ ] The source-file guard (`study-tags-seed.test.ts:79-87`) is confirmed still green and is named as
      the file-level half of the proof, so the two halves are distinguishable in the artifact. _Verify:
      the test's name and file appear in the artifact beside the query._
- [ ] A seeded word with a null rank, or a duplicated rank, makes the check report it — proven with a
      fixture or a deliberately mutated row. _Verify: the mutation and the non-empty report are recorded._
- [ ] The derivation is restated wherever the 200 is printed: ranked by `frequencyRank`, **not** measured
      spoken frequency, with epics 35 and 38 named as the future measured replacement. _Verify: the
      artifact's sentence matches `word-tags.json`'s `derivedFrom` line in substance._
- [ ] No rank value or word id changes in this story unless a measurement replaces it, and then the data
      file and the table move in one commit. _Verify: a diff of `word-tags.json` is empty; the seed
      writes zero rows on re-run._
- [ ] The overlap with the HSK 1–2 set is stated: a ranked word may also be HSK 1–2, and it keeps one
      `Word` row. _Verify: one join across the two sets, recorded in the artifact, returns no duplicate
      `Word` row._

## Business Rules

1. **Density and uniqueness are structural, not cosmetic.** A gap means "top N" has two meanings
   depending on which N.
2. **The rank is derived; say so every time.** A derived ordering presented as a spoken-frequency
   measurement is the mislabelling this epic exists to remove.
3. **The data file is the source; the table is the result.** A fix is a file change plus a re-seed, never
   an `UPDATE`.
4. **D1–D6 are settled (2026-12-14).** The rank half of AC3 is independent of 28.6's audio assertion,
   and D4 forbids a stored audio column.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.6: Audio Metadata for the Top 200** _(link to [`story-28-6-top-200-audio-metadata.md`](story-28-6-top-200-audio-metadata.md))_ (Successor — the audio half of AC3)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Consumer — asserts the 200)
- **Epic 27** (Predecessor — populated `casualSpokenRank` and its guard test)
- **Epics 35 and 38** (Consumers — weighted composition over the ranked set)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
