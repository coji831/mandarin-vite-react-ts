---
purpose: "Story 28.1 — define the HSK 1–2 word set by query over the tags that already exist, and record both the corpus figure and the syllabus label"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 28.1: HSK 1–2 Word Scope and the Coverage Floor

**Last Updated:** December 14, 2026

## Description

**As the** data owner,
**I want** the HSK 1–2 word set defined by a query over the tags the corpus already carries,
**So that** every later count has one denominator and "500" is never mistaken for a corpus state.

## Business Value

The epic's goal names "500 HSK 1-2 words", and four other acceptance criteria count against "the HSK
1–2 words" without saying which ones. Measured on 2026-12-14, the corpus already holds **1,272 source
rows** (500 L1 + 772 L2) and **1,261 junction rows** (497 + 764) at those two levels, inside a
`WordHskLevel` table of **11,042 rows** over **10,943 distinct words**.

`500` is not a corpus figure at all: it is the 2025 syllabus's **cumulative** L2 value
(`packages/shared-constants/src/hsk-word-counts.js:35`), and the 2021-draft series in the same file
(`:40`) also totals 1,272 — so the two numbers coincide for a reason that has nothing to do with the
data. Without this story the denominator is unfixed, so "500 HSK 1-2 words" can be read three ways
(target, floor, or current state), and each reading implies a different amount of work: assertion,
pruning, or nothing. **D1 settled that on 2026-12-14:** the requirement is a coverage floor of **≥500
words**, asserted over the 1,261 junction rows that exist — no pruning and no re-tagging of the 1,272
source rows.

## Acceptance Criteria

- [ ] The HSK 1–2 word set is defined by a query over `WordHskLevel` (`hskLevel IN (1,2)`), and the
      query text plus its row count are recorded in the verification artifact. _Verify: running the
      recorded query returns 1,261 junction rows today; the artifact carries the query and the result._
- [ ] The set's size is stated as a **coverage floor of ≥500 words**, asserted over the 1,261 existing
      L1–L2 `WordHskLevel` junction rows (497 L1 + 764 L2), and every count in this story and in the
      artifact is written as "at least 500", never as an exact target. _Verify: the D1 entry in
      [`README.md`](README.md) records the floor (owner, 2026-12-14); a read of this story and the
      artifact finds no exact-count wording._
- [ ] No `Word` row is deleted, re-tagged or merged to reach a number. `Word` stays at 10,943 distinct
      words and `WordHskLevel` stays at 11,042 rows across this story. _Verify: before/after counts in
      the same artifact; a diff of `content/seed/phase2/word-hsk-levels.json` is empty._
- [ ] The overlap rule is asserted: a word that is both in the Top 200 and HSK 1–2 has exactly one
      `Word` row and one `WordHskLevel` row per level. _Verify: a join from the 200 casual ranks into
      `WordHskLevel` returns no second `Word` row per ranked word._
- [ ] The syllabus label and the corpus figure are recorded as a pair — 500 (2025 cumulative L2) next
      to 1,261 (junction rows today) — so neither is ever quoted for the other. _Verify: the pair
      appears in the artifact and in this story's Business Value section._
- [ ] The 57-distinct-word shortfall against the syllabus's 11,000 is restated as named-and-unfilled,
      with its receiver (EXP-01, post-v1 content expansion). _Verify: the row exists in the artifact's
      deferral table._

## Business Rules

1. **The set is defined by query over stored tags, never by a hand-maintained list.** A list in a doc
   drifts from the junction table on the next seed.
2. **`500` is a syllabus label; `1,261` is the corpus state.** Any doc that prints one must print what
   it is.
3. **Overlap is shared, not duplicated.** A glue word that is also HSK 1–2 keeps one `Word` row.
4. **No content is invented and no tag is deleted to reach a number** — the epic forbids adding
   synthetic rows, and deleting real L2 tags to satisfy a label is the same error in the other
   direction.
5. **D1 is settled and not re-openable.** The owner fixed the requirement as a coverage floor of ≥500
   over the 1,261 junction rows on 2026-12-14. A story that asserts an exact 500, or that prunes or
   re-tags a row to reach the syllabus label, is a scope change nobody approved.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.2: Word→Character Coverage as an Assertion** _(link to [`story-28-2-word-character-coverage.md`](story-28-2-word-character-coverage.md))_ (Successor — consumes this story's set)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Consumer — asserts this story's count)
- **Epic 27** (Predecessor — the junction widening that made 11,042 rows exist)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
