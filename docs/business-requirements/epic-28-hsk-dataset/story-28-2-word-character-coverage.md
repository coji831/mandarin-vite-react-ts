---
purpose: "Story 28.2 — turn word→character coverage from an assumption into a counted check in the verify path"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 28.2: Word→Character Coverage as an Assertion

**Last Updated:** December 14, 2026

## Description

**As the** product,
**I want** every HSK 1–2 word proven to resolve to its constituent characters,
**So that** a word with no characters is a failing check rather than a warning nobody reads.

## Business Value

The epic's first boundary item is "cross-link every HSK 1–2 word to its constituent recognition
characters … and assert coverage rather than assuming it". The junction exists and is populated —
`WordCharacter` (`apps/backend/prisma/schema.prisma:505-516`) holds 21,715 seed rows — but **nothing
asserts coverage**. The pipeline's checks are foreign-key existence, pair uniqueness and sequence order
(`apps/backend/scripts/verify/verify-pipeline.ts:390-421`, `:674-746`), and an unresolved glyph is a
build-time warning (`apps/backend/scripts/enrich/build-word-entries.ts:272,377`) that no gate reads.

That gap is what this story closes: "the words are cross-linked" becomes a number with a fixture that
proves the number can move, so a word whose characters fail to resolve cannot ship silently.

## Acceptance Criteria

- [ ] A coverage check reports, for the set fixed in 28.1, two counts: HSK 1–2 words with zero
      `WordCharacter` rows, and HSK 1–2 words whose constituents did not resolve to a `Character`.
      _Verify: the check runs against a seeded database and prints both counts; the artifact records
      the run._
- [ ] The check lives in the verify path beside the existing FK, pair-uniqueness and sequence-order
      checks, and does not depend on the build-time warning to fire. _Verify: the check's file and
      function are named in the artifact; removing the warning does not disable it._
- [ ] A deliberately unlinked word in a fixture makes the check report it, proving the check is not a
      no-op. _Verify: the fixture and the non-empty report are recorded in the artifact._
- [ ] The artifact records the junction seed count (21,715) and the coverage figure for the HSK 1–2 set,
      both measured rather than copied. _Verify: the two numbers reproduce from a re-run._
- [ ] The check's verdict is stated explicitly — fail, or report-only — and a report-only verdict names
      the story that promotes it to a failure. _Verify: one line in the check's header comment and one
      line in the artifact._
- [ ] The check does not alter any seeded row. _Verify: re-running the seed after the check writes zero
      rows._

## Business Rules

1. **Coverage is measured per word, not per character.** A character with many words is not coverage;
   the question is whether the word has a way to be read.
2. **A build-time warning is not evidence.** If the check only warns, it is the same gap with a new
   file.
3. **The check reads the database, not the seed files** — the promise is about what was seeded.
4. **D1 is settled for the set's size.** The check is written against `hskLevel IN (1,2)` and asserts
   coverage against the ≥500 floor the owner recorded on 2026-12-14; the artifact reports the measured
   figure beside the floor, never as an exact target.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.1: HSK 1–2 Word Scope and the Coverage Floor** _(link to [`story-28-1-hsk-1-2-word-scope.md`](story-28-1-hsk-1-2-word-scope.md))_ (Predecessor — defines the set)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Sibling — both extend the verify path)
- **Epic 27** (Predecessor — the seed tags this story counts against)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
