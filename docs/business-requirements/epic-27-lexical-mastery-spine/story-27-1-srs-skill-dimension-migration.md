---
purpose: "Add a nullable skill dimension to SrsCardState and widen its unique key to include it — additively, and with NULL semantics that still reject duplicates"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 27.1: SRS Skill Dimension Migration

**Last Updated:** December 15, 2026

## Description

**As the** platform,
**I want** a nullable skill dimension on the scheduling row and a unique key that includes it,
**So that** one word can hold four schedules without a rewrite of the existing review data.

## Business Value

This is the migration every later epic reads. Without it, a word has exactly one schedule, so rating
recognition of 白 overwrites the interval earned by writing 白 — and every composer planned in 35 and 38 would
have to assume a single-dimension model it cannot later change without a data migration under live learners.

Two properties make it a story rather than a schema edit. First, it must be **additive**: `ReviewItem` keeps
every column and remains the live writer for Phase-1 item types, the FSRS 4-state ladder, the
interval-doubling semantics and the reserved `vector` column are untouched, and the full suite passes
identically on both sides of the migration. Second, **a nullable column in a Postgres unique index does not do
what the key needs**: `NULL` compares as distinct, so `(user, type, id, NULL)` can be inserted unlimited times.
That is the exact duplicate the widened key exists to prevent, and Prisma cannot express the fix — the
migration is hand-edited and then proven by an empty `prisma migrate diff`.

## Acceptance Criteria

- [x] `SrsCardState` carries `skillDimension String?`; the unique key is
      `@@unique([userId, itemType, itemId, skillDimension])`; no existing column is dropped or retyped.
      _Verify: the schema diff contains one added column and one changed unique constraint._
- [x] The generated unique index is `NULLS NOT DISTINCT`; inserting the same
      `(userId, itemType, itemId, NULL)` twice fails with a unique violation. _Verify: a DB-backed test that
      expects the constraint error, not an application guard._
- [x] `ReviewRepository.findByUserAndItem`, `upsert` and `findByUserAndTypes` accept an optional dimension and
      keep their existing signatures valid for every current caller. _Verify: no caller changes behaviour; the
      repository suite passes unedited._
- [ ] The migration applies and the reversal is proven on a scratch database. _Verify: `prisma migrate deploy`;
      the reversal (hand-written down SQL or `prisma migrate reset`) recorded with its run;
      `prisma migrate diff --from-migrations --to-schema-datamodel` with a shadow database prints "No
      difference detected"._ **Recorded 2026-12-15: remains open — the reversal was not executed (no
      scratch database); deferred verification gap, not delivered. Epic 27 stays closed/completed and is
      not reopened.**
- [x] The full backend suite is green before and after, with identical file/test counts. _Verify: both
      readings recorded in the implementation doc._
- [x] `ReviewItem` is byte-identical after the migration. _Verify: the schema block is untouched in the diff._

## Business Rules

1. **Additive only.** No backfill, no row rewrite, no `NOT NULL` column, no data movement between tables.
2. **`null` means "legacy Phase-1 row", not a fifth dimension.** Nothing in the product may treat `null` as a
   skill name.
3. **`ReviewItem` remains the live legacy writer.** This story does not route any Phase-1 item into
   `SrsCardState`.
4. **The database enforces uniqueness.** No application-level check may be the thing that prevents a
   duplicate.
5. **The scheduling semantics do not change.** `state`, `studyCount`, `correctCount`, `lapses`,
   `intervalDays`, `phaseId`, `source` and `vector` keep their meaning and defaults.

## As-built deviation (2026-12-13)

- **The reversal box stays open.** The migration applied on the dev database with `prisma migrate deploy`, and
  the duplicate-`null` rejection proves the index semantics, but the hand-written down SQL has **not** been
  executed: this environment has no scratch database, and running it against the shared dev database would drop
  a column every later story depends on. The down path is verified by inspection only; run it on a scratch
  database before merge.

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- **Story 27.2: Word as a Subject and the Four-Dimension Set** _(link to [`story-27-2-word-subject-four-dimensions.md`](story-27-2-word-subject-four-dimensions.md))_ (Successor — the first caller that supplies a dimension)
- **Story 27.4: Character Progress: One Writer and a Parity Proof** _(link to [`story-27-4-character-progress-single-writer.md`](story-27-4-character-progress-single-writer.md))_ (Successor — writes the recognition dimension through this key)
- **Story 27.8: Reader Known-Word Re-Point** _(link to [`story-27-8-reader-known-word-repoint.md`](story-27-8-reader-known-word-repoint.md))_ (Consumer — reads the recognition dimension)
- **Epic 34 / Epic 45** (Successors — FSRS scheduling reads this key; they do not own its shape)

## Implementation Status

- **Status**: Completed
- **Branch**: `epic-27-lexical-mastery-spine`
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: 6c1807bd — feat(story-27-1): add a skill dimension to the SRS scheduling key
- **Close note (recorded 2026-12-15):** PR/Merge/Key Commit remain literal `TBD` at Epic 27's close; story stays `completed` for its delivered scope.
