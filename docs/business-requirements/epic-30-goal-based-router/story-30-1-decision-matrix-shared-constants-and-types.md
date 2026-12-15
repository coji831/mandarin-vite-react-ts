---
purpose: "Story 30.1 — the goal-router decision matrix, option constants, timeline → weeklyStudyHours table, decideGoal and validation in one pure shared module, plus typed shared fields; exhaustive 36-row table test"
status: planned
last-verified: 2026-12-15
type: story
---

# Story 30.1: Decision Matrix, Shared Constants and Types

**Last Updated:** December 15, 2026

## Description

**As the** platform,
**I want** the three-question decision matrix, its option values, the timeline → hours table and its
validation in one pure shared module with typed shared fields,
**So that** every path through the three questions produces exactly one track deterministically and
the server can recompute the decision rather than trusting a client.

## Business Value

Epic 30's AC1 requires that each path through the three questions produces exactly one of the two
tracks deterministically, "table test over the decision matrix"; AC2 requires that "not sure" routes
to Standard HSK. The matrix, the option values and the timeline → hours mapping exist nowhere in the
tree today, and `PhaseGate.track` is an untyped `string?` in `packages/shared-types/src/index.ts:20`.

The design brief puts the matrix in **one pure shared module** (recommended
`packages/shared-constants/src/goal-router.js` + `index.d.ts`), alongside the landed
`learning-tracks.js` constants, so client and server cannot drift: the frontend imports it for
display/prefill only and the backend recomputes on submit. The matrix (3 objectives × 4 horizons × 3
handwriting values = 36 paths; 30 `standard_hsk`, 6 `fast_casual`) and the timeline → hours values
(7/5/3/2) are owner-approved (Q1/Q2/Q3 APPROVED 2026-12-15, owner approved the recommended default;
design spec §11). This story is **M1**, unblocked for implementation (Q8 approved 2026-12-15) and green
on Epic 27's constants (`LEARNING_TRACKS`, `TRACK_SOURCES`, `isLearningTrack`).

## Acceptance Criteria

- [ ] A pure shared module (proposed `packages/shared-constants/src/goal-router.js` + `index.d.ts`,
      exported from `@mandarin/shared-constants`) exports the option constants (`GOAL_OBJECTIVES`,
      `GOAL_HORIZONS`, `HANDWRITING_TOLERANCES`), the timeline → `weeklyStudyHours` table
      (`GOAL_STUDY_HOURS`) and `decideGoal(answers)` returning
      `{ track, weeklyStudyHours, syllabusPreference, goalObjective }` — deterministic, with no I/O.
      _Verify: unit test + export check._
- [ ] The exhaustive **36-row table test** (3 objectives × 4 horizons × 3 handwriting values) asserts
      30 `standard_hsk` and 6 `fast_casual` and the rule precedence of the approved matrix (Q1
      approved 2026-12-15). _Verify: Vitest table test._
- [ ] "Not sure" → `standard_hsk` with intent `not_sure`; certification surfaces
      `syllabusPreference` only, offering `"2025"` (HSK 3.0) only — Q3 approved 2026-12-15, option
      (a); never an unmodelled "HSK 2.0" choice; `everyday` / `not_sure` produce a null syllabus.
      _Verify: rule tests._
- [ ] Validation helpers reject unknown objective / horizon / handwriting / syllabus values and
      reject a syllabus supplied for a non-certification objective. _Verify: negative tests._
- [ ] Shared types add `LearningTrack = "fast_casual" | "standard_hsk"` and the new optional
      `PhaseGate` fields (Q4/Q11 approved 2026-12-15: `weeklyStudyHours?`, `syllabusPreference?`,
      `goalObjective?`, with raw answers `goalHorizon?` / `handwritingTolerance?` optional);
      `isPhaseGate` stays backward-compatible. _Verify: typecheck + existing fixtures._
- [ ] The module consumes the landed Epic 27 constants (`LEARNING_TRACKS`, `TRACK_SOURCES`,
      `isLearningTrack`) and introduces no new track value. _Verify: code review + test._

## Business Rules

1. **One pure source.** The matrix lives in one shared module; no second copy in component or service
   code.
2. **The server recomputes.** The client may import the module for display/prefill only; the backend
   never trusts a client-provided track.
3. **Closed sets only.** Track values come from `LEARNING_TRACKS`; the syllabus preference offers
   only the modelled `"2025"` (HSK 3.0) — owner decision Q3 approved 2026-12-15 (option (a)); no
   unmodelled "HSK 2.0" value is added or presented.
4. **Owner-approved constants.** The matrix (Q1), hours table (Q2) and syllabus option (Q3) are
   APPROVED (2026-12-15, owner approved the recommended default); constants ship as approved.
5. **M1, unblocked for implementation (Q8 approved 2026-12-15).** Depends only on landed Epic 27
   constants; no dependency on Epics 28/29/35/38.

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.0: Slice 0 — BR Pack, Implementation Spec, Design Spec and Premise Corrections** _(link to [`story-30-0-br-pack-design-spec-and-premise-corrections.md`](story-30-0-br-pack-design-spec-and-premise-corrections.md))_ (Predecessor — the design spec and approved decision record)
- **Story 30.2: Storage Migration, Shared Type and OpenAPI** _(link to [`story-30-2-storage-migration-shared-type-and-openapi.md`](story-30-2-storage-migration-shared-type-and-openapi.md))_ (Successor — consumes the shared types)
- **Story 30.3: Goal-Router Backend API** _(link to [`story-30-3-goal-router-backend-api.md`](story-30-3-goal-router-backend-api.md))_ (Consumer — server recompute)
- **Story 30.5: Goal-Router Wizard Surface** _(link to [`story-30-5-goal-router-wizard-surface.md`](story-30-5-goal-router-wizard-surface.md))_ (Consumer — display/prefill only)
- **Implementation 30.1** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-1-decision-matrix-shared-constants-and-types.md`](../../issue-implementation/epic-30-goal-based-router/story-30-1-decision-matrix-shared-constants-and-types.md))_ (Mirrored implementation record)
- **Story 27.3: Learner Track and History** _(link to [`../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md`](../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md))_ (Dependency — `LEARNING_TRACKS`, `TRACK_SOURCES`, `isLearningTrack`)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
