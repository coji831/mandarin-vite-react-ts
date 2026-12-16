---
purpose: "Re-point the reader's known-word ratio and known-word set onto the recognition dimension, so one definition of known serves the library and the Phase 3→4 gate"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 27.8: Reader Known-Word Re-Point

**Last Updated:** December 15, 2026

## Description

**As a** reader,
**I want** "known" to mean the same thing in the library and in the phase gate,
**So that** the ratio I see and the gate I must clear cannot disagree.

## Business Value

The product currently calls a word known in two unrelated ways:

- **The library** (`ReadersService.computeKnownWordIds`) asks
  `getUserKnownLevel(userId)` and marks a segment known if its static HSK level is at or below that number.
- **The Phase 3→4 gate** (`ProgressionService.computeKnownWordRatio`) asks
  `CharacterProgress.confidence > 0` — a column story 27.4 makes real for the first time.

Two definitions means a learner can be told a passage is 92% known and then be refused the comprehension gate
for the same passage. OI-1 step 5 puts the re-point in this epic for exactly that reason: the recognition
dimension becomes the single answer, and the derived HSK level survives only as a labelled cold-start
fallback for a learner with no SRS rows at all.

This is the only story in the epic that changes a shipped gate's answer, so it lands last among the code
stories and runs with the Phase-3 regression suite in the same commit.

## Acceptance Criteria

- [x] `computeKnownWordRatio` computes from the recognition dimension's projection, not from a static level or
      a second table. _Verify: unit tests over a fixed projection; the query shape is the projection's._
- [x] `computeKnownWordIds` uses the same definition, with the derived level as an explicit fallback when the
      learner has no recognition rows. _Verify: two tests — one learner with rows, one without — asserting
      which definition answered._
- [x] A learner with recognition rows clears the character-count gate and yields a non-zero known-word ratio
      for a passage built from those characters. _Verify: a gate test with the real writer from 27.4._
- [x] A learner with no rows sees exactly today's answer. _Verify: a regression test pinned to the current
      derived-level behaviour._
- [x] The library card and the gate agree on the same passage for the same learner, within the ratio's
      rounding. _Verify: a parity test asserting both readings against one fixture._
- [x] No Phase-3 route or gate regresses. _Verify: the full backend suite plus the Phase-3 slice green; no
      change to `GATE_THRESHOLDS`._
- [x] No user-visible copy changes; the reader still prints no known-word percentage. _Verify: no `.tsx` in the
      diff; `check:page-inventory` unchanged._

## Business Rules

1. **One definition of known.** The recognition dimension, projected, is the answer.
2. **Cold start is explicit.** A learner with no rows falls back to the derived HSK level, and the code says so
   where the fallback lives.
3. **Thresholds do not move.** This story changes what is measured, not what is required.
4. **Character identity is `Character.id`.** The ratio is per character, over unique CJK characters in the
   passage, as today.
5. **A gate that becomes passable is the point.** The reachability of Phase 3→4 is recorded as an intended
   change, and its calibration stays with epic 35 (A28).

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- **Story 27.2: Word as a Subject and the Four-Dimension Set** _(link to [`story-27-2-word-subject-four-dimensions.md`](story-27-2-word-subject-four-dimensions.md))_ (Predecessor — the recognition dimension)
- **Story 27.4: Character Progress: One Writer and a Parity Proof** _(link to [`story-27-4-character-progress-single-writer.md`](story-27-4-character-progress-single-writer.md))_ (Predecessor — the projection)
- **Epic 21** (Predecessor — the graded readers and their stored ratio)
- **Epic 35** (Successor — P3→4 gate calibration, A28)

## Implementation Status

- **Status**: Completed _(corrected 2026-12-15 from body `Planned` to match front-matter/README)_
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: cc3dba74 — refactor(story-27-8): make the reader known-word rule use the projection
