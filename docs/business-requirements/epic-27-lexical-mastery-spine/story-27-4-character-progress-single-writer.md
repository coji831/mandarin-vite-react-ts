---
purpose: "Give CharacterProgress exactly one writer — the recognition dimension — and prove the projection agrees with a recomputation"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 27.4: Character Progress: One Writer and a Parity Proof

**Last Updated:** December 15, 2026

## Description

**As a** learner,
**I want** the phase gates to measure my actual character knowledge,
**So that** a gate I have earned can finally pass instead of reading zero forever.

## Business Value

Measured on 2026-12-13: nothing in `apps/backend/src` ever inserts or updates a `CharacterProgress` row. The
table is **read** in two places and written in none:

- `ProgressionService.checkCharacterCountGate` counts rows with `confidence > 0` and fails the learner below
  500 — the Phase 2→3 gate.
- `ProgressionService.computeKnownWordRatio` computes the passage ratio from the same filter and fails the
  learner below the comprehension threshold — the Phase 3→4 gate.

Both gates are therefore **unreachable, not strict**: the answer is zero for every learner alive. This story
gives the table its single writer and proves the writer and the projection cannot disagree. The parity test is
the deliverable that matters — a writer without parity just moves the drift one release later.

The epic forbids a fourth state layer. The fix is not a new table or a sync job: the recognition dimension
writes the projection **in the same transaction** as the SRS row, so there is no window where the two differ
and nothing to reconcile later.

## Acceptance Criteria

- [x] `CharacterProgress` is written only by the `digital_recognition` write path. _Verify: a source scan
      finds exactly one `prisma.characterProgress.(create|createMany|upsert|update|updateMany|delete)` call
      site in `apps/backend/src`, inside the recognition service._
- [x] The projection write and the SRS row write share one transaction; a failure in either leaves neither.
      _Verify: a transaction test that throws after the SRS write and asserts no `CharacterProgress` change._
- [x] **Parity:** after an arbitrary rating sequence over recognition rows, `CharacterProgress` equals a full
      recomputation from those rows. _Verify: a property-style test over a generated sequence (mixed ratings,
      repeated words, a lapse) comparing every projected field, with the field mapping documented in one
      place._
- [x] `checkCharacterCountGate` returns a non-zero learned count for a learner with 500 recognition rows.
      _Verify: the gate test with the real writer, not a mocked count._
- [x] `computeKnownWordRatio` returns a ratio above zero for a passage whose characters the learner has
      recognition rows for. _Verify: the gate test with the real writer._
- [x] The thresholds are unchanged. _Verify: `GATE_THRESHOLDS` is untouched in the diff._
- [x] The `audio_spoken`, `handwriting` and `grammar_usage` dimensions write SRS rows only and leave
      `CharacterProgress` untouched. _Verify: a test per dimension asserting no projection change._
- [x] No fourth state layer. _Verify: the migration adds no table._

## Business Rules

1. **One writer.** The projection never has a second source.
2. **Same transaction.** No eventual consistency between the SRS row and the projection.
3. **`confidence` has one documented definition** derived from the recognition dimension, and the mapping for
   `studyCount`, `correctCount`, `nextReview`, `currentDelay` and `lapseCount` is written down beside it.
4. **Character identity is `Character.id`**, resolved from the word's characters — the projection is per
   character even when the rating was per word.
5. **Gates own their thresholds.** This story makes the measurement real; calibration is epic 35's (A28).

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- **Story 27.1: SRS Skill Dimension Migration** _(link to [`story-27-1-srs-skill-dimension-migration.md`](story-27-1-srs-skill-dimension-migration.md))_ (Predecessor)
- **Story 27.2: Word as a Subject and the Four-Dimension Set** _(link to [`story-27-2-word-subject-four-dimensions.md`](story-27-2-word-subject-four-dimensions.md))_ (Predecessor — the recognition dimension)
- **Story 27.8: Reader Known-Word Re-Point** _(link to [`story-27-8-reader-known-word-repoint.md`](story-27-8-reader-known-word-repoint.md))_ (Successor — reads the projection)
- **Epic 35** (Successor — P3→4 reachability and review calibration, A28)

## Implementation Status

- **Status**: Completed _(corrected 2026-12-15 from body `Planned` to match front-matter/README)_
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: ffc307e1 — feat(story-27-4): make CharacterProgress a projection with one writer
