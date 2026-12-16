---
purpose: "Add a nullable learning track to the learner record and an append-only switch history, with no UI and no reader"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 27.3: Learner Track and Append-Only History

**Last Updated:** December 15, 2026

## Description

**As the** product owner,
**I want** each learner to carry a track and an append-only record of every switch,
**So that** epics 35 and 38 can compose a queue without inventing the learner's intent.

## Business Value

BM-4 makes the dual-path shape a product decision: two tracks over one vocabulary layer (Fast Casual,
80/20/0 and spoken-first; Standard HSK, balanced and certification-first), with a one-way bridge in intent
from the casual path into HSK. The vocabulary layer this epic builds is shared; the **choice** is per learner,
and it has to be stored before a composer can weight anything.

Two details decide whether the record is honest:

- **It lives on the learner's progress row, not on `User`.** `PhaseGate` is the one row per user that already
  holds `currentPhase` — the record BM-3 calls "the learner record". Identity is not pedagogy; the separate
  `LearnerProfile` that would have held this was the retired epic-40 scope.
- **It is nullable, and the history is append-only.** A learner who has not chosen must not be recorded as
  having chosen; the goal-based router (epic 30) writes the first value. Every change is a new row, so "when
  did this learner move to the HSK path" is answerable without a mutable timestamp.

Nothing in this epic reads the track. It is storage plus a service, which is why the epic is `UI: none`.

## Acceptance Criteria

- [x] `PhaseGate` carries `track String?`; the permitted values are exactly `fast_casual` and `standard_hsk`,
      declared once as a frozen constant and exported from `packages/shared-constants` (`src/index.js` and
      `src/index.d.ts`). _Verify: a unit test on the constant; a service test rejecting any other value._
- [x] `LearnerTrackHistory` records `id`, `userId`, `track`, `previousTrack?`, `source`, `createdAt`, with an
      index on `(userId, createdAt)`. _Verify: the migration adds one table and one index._
- [x] The history is **append-only**: the repository exposes insert and list only — no update, no delete, no
      upsert. _Verify: the repository interface has no mutating method beside `create`; a source scan finds
      no `learnerTrackHistory.update` or `.delete`._
- [x] Setting a track writes the new value and one history row in a single transaction. _Verify: a
      transaction test that fails the history insert and asserts the `PhaseGate` update rolled back._
- [x] Setting the track to its current value is a no-op and writes no history row. _Verify: a test that calls
      the setter twice and asserts one history row._
- [x] A learner with no choice reads `null`, and nothing writes a default at signup, guest creation or first
      login. _Verify: tests for the registered and guest paths asserting `track === null`._
- [x] No route, component, page or composer reads the track in this story. _Verify: a source scan for
      `track` outside the module, the constant and the schema._

## Business Rules

1. **Two values, exact strings.** `fast_casual` | `standard_hsk`.
2. **`null` means "not chosen".** It is never rendered as a track and never silently defaulted.
3. **History is append-only.** A correction is a new row with its own `source`, never an edit.
4. **The bridge is one-way in intent, not enforced here.** The record accepts any change and stores
   from → to; whether returning to `fast_casual` is offered is a product decision for epic 30, not a lock in
   the data.
5. **The switch is server-side.** No client flag decides a learner's track.

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- **Story 27.1: SRS Skill Dimension Migration** _(link to [`story-27-1-srs-skill-dimension-migration.md`](story-27-1-srs-skill-dimension-migration.md))_ (Predecessor — same migration band)
- **Epic 30** (Successor — the goal-based router writes the first value)
- **Epic 35 / Epic 38** (Successors — the composers that read it)
- **Epic 40** (Successor — the pivot reads the track and the mastered-spoken count)

## Implementation Status

- **Status**: Completed _(corrected 2026-12-15 from body `Planned` to match front-matter/README)_
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: 488e1bf5 — feat(story-27-3): give the learner a track and an append-only history
