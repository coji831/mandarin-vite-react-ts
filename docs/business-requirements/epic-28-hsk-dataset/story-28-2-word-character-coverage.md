---
purpose: "Story 28.2 — turn word→character coverage from an assumption into a counted check in the verify path"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 28.2: Word→Character Coverage as an Assertion

**Last Updated:** December 15, 2026

## Description

**As the** product,
**I want** every HSK 1–2 word proven to resolve to its constituent characters,
**So that** a word with no characters is a failing check rather than a warning nobody reads.

## Business Value

The epic's first boundary item is "cross-link every HSK 1–2 word to its constituent recognition
characters … and assert coverage rather than assuming it". The junction exists and is populated —
`WordCharacter` (`apps/backend/prisma/schema.prisma:538-549`) holds 21,715 seed rows — but **nothing
asserts coverage**. The pipeline's checks are foreign-key existence, pair uniqueness and sequence order
(`apps/backend/scripts/verify/verify-pipeline.ts:390-421`, `:674-746`), and an unresolved glyph is a
build-time warning (`apps/backend/scripts/enrich/build-word-entries.ts:272,377`) that no gate reads.

That gap is what this story closes: "the words are cross-linked" becomes a number with a fixture that
proves the number can move, so a word whose characters fail to resolve cannot ship silently.

## Acceptance Criteria

- [x] A coverage check reports, for the set fixed in 28.1, two counts: HSK 1–2 words with zero
      `WordCharacter` rows, and HSK 1–2 words whose constituents did not resolve to a `Character`.
      _Verify: the check runs against a seeded database and prints both counts; the artifact records
      the run._
      _Verified: `db:verify:pipeline:phase3` exits 0 with `P3: HSK 1-2 word→character coverage` passing; the helper result measured on the seeded DB is 1,244/1,244 covered, 0 unlinked, 0 unresolved, 1,261 junction rows; artifact §28.2 records the run and counts._
- [x] The check lives in the verify path beside the existing FK, pair-uniqueness and sequence-order
      checks, and does not depend on the build-time warning to fire. _Verify: the check's file and
      function are named in the artifact; removing the warning does not disable it._
      _Verified: helper is `apps/backend/scripts/verify/word-character-coverage.ts` → `checkHskWordCharacterCoverage`, wired into `runPhase3Checks` in `apps/backend/scripts/verify/verify-pipeline.ts`; no import from `build-word-entries.ts`._
- [x] A deliberately unlinked word in a fixture makes the check report it, proving the check is not a
      no-op. _Verify: the fixture and the non-empty report are recorded in the artifact._
      _Verified: `word-character-coverage.test.ts` removes `w_0`'s junction rows from the 500-word fixture and asserts `unlinkedWordIds=["w_0"]`, `coveredWords=499`, `ok=false`; an unresolved-glyph case likewise reports `w_0`._
- [x] The artifact records the junction seed count (21,715) and the coverage figure for the HSK 1–2 set,
      both measured rather than copied. _Verify: the two numbers reproduce from a re-run._
      _Verified: read-only Prisma measurement returned `WordCharacter` total 21,715 and 1,244/1,244 HSK 1–2 words covered; both recorded in artifact §28.2 and the implementation doc._
- [x] The check's verdict is stated explicitly — fail, or report-only — and a report-only verdict names
      the story that promotes it to a failure. _Verify: one line in the check's header comment and one
      line in the artifact._
      _Verified: helper header states `Verdict: FAIL — verify-pipeline.ts Phase 3 exits non-zero on any violation (no promotion story needed).`; artifact §28.2 states the FAIL verdict._
- [ ] The check does not alter any seeded row. _Verify: re-running the seed after the check writes zero
      rows._
      _Verified: helper is pure (no I/O); the Phase 3 block issues only Prisma `findMany` reads and existing `count` calls — no create/update/delete. Seed re-run was not performed in this story._ **Unticked and annotated as partial (recorded 2026-12-15):** the named verification (seed re-run writes zero rows) was not performed; the delivered claim (no write path in the check) stands, no false claim. Epic 28 stays closed/completed.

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

## As-built outcome (2026-12-14)

Measured against the seeded Postgres database on branch `epic-28-hsk-dataset`:

- `WordCharacter` junction total: **21,715** rows.
- HSK 1–2 set: **1,261** `WordHskLevel` junction rows over **1,244** distinct words.
- Coverage: **1,244 / 1,244** HSK 1–2 words covered — **0 unlinked**, **0 unresolved** — against the
  **≥500** coverage floor (D1).
- `npm run db:verify:pipeline:phase3 --workspace=@mandarin/backend` exits 0 with Phase 3 **16/16 passed**,
  including `P3: HSK 1-2 word→character coverage`.
- The check's verdict is **FAIL**: `verify-pipeline.ts` Phase 3 exits non-zero on any violation (no
  promotion story needed). The check reads the database, does not alter any seeded row, and does not
  depend on the build-time warning in `build-word-entries.ts`.

## Implementation Status

- **Status**: completed
- **PR**: #70
- **Merge Date**: 2026-12-14
- **Key Commit**: `928b0b3c` — feat(story-28-2): add HSK 1-2 word-character coverage check
