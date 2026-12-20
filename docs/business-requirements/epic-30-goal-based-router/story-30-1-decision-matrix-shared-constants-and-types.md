---
purpose: "Story 30.1 — the goal-router decision matrix, option constants, timeline → weeklyStudyHours table, decideGoal and validation in one pure shared module, plus typed shared fields; exhaustive 36-row table test"
status: completed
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
tree today, and `PhaseGate.track` is an untyped `string?` in `packages/shared-types/src/index.ts`
(`:20` at planning; this story typed it as `LearningTrack | null` at `:62`).

The design brief puts the matrix in **one pure shared module** (recommended
`packages/shared-constants/src/goal-router.js` + `index.d.ts`), alongside the landed
`learning-tracks.js` constants, so client and server cannot drift: the frontend imports it for
display/prefill only and the backend recomputes on submit. The matrix (3 objectives × 4 horizons × 3
handwriting values = 36 paths; 30 `standard_hsk`, 6 `fast_casual`) and the timeline → hours values
(7/5/3/2) are owner-approved (Q1/Q2/Q3 APPROVED 2026-12-15, owner approved the recommended default;
design spec §11). This story is **M1**, unblocked for implementation (Q8 approved 2026-12-15) and green
on Epic 27's constants (`LEARNING_TRACKS`, `TRACK_SOURCES`, `isLearningTrack`).

## Acceptance Criteria

- [x] A pure shared module (`packages/shared-constants/src/goal-router.js` + `index.d.ts`, exported
      from `@mandarin/shared-constants`) exports the option constants (`GOAL_OBJECTIVES`,
      `GOAL_HORIZONS`, `HANDWRITING_TOLERANCES` and the `*_VALUES` arrays), `GOAL_STUDY_HOURS`,
      `GOAL_ROUTER_SYLLABUSES`, `GOAL_ROUTER_SYLLABUS_VALUES`, `DEFAULT_GOAL_ROUTER_SYLLABUS`, the
      `isGoalObjective` / `isGoalHorizon` / `isHandwritingTolerance` / `isGoalSyllabus` predicates,
      `validateGoalAnswers(answers)` and `decideGoal(answers)` returning
      `{ track, weeklyStudyHours, syllabusPreference, goalObjective }` — deterministic, with no I/O.
      _Verify: unit test + export check._ **2026-12-15:** implemented and verified —
      `goal-router.test.js` (re-export + determinism + validation tests); shared-constants suite
      5 files / 42 tests passed.
- [x] The exhaustive **36-row table test** (3 objectives × 4 horizons × 3 handwriting values) asserts
      30 `standard_hsk` and 6 `fast_casual` and the rule precedence of the approved matrix (Q1
      approved 2026-12-15). _Verify: Vitest table test._ **2026-12-15:** implemented —
      `goal-router.test.js` asserts all 36 rows (30/6 totals) and determinism across the full space;
      passed.
- [x] "Not sure" → `standard_hsk` with intent `not_sure`; certification surfaces
      `syllabusPreference` only, offering `"2025"` (HSK 3.0) only — Q3 approved 2026-12-15, option
      (a); never an unmodelled "HSK 2.0" choice; `everyday` / `not_sure` produce a null syllabus.
      _Verify: rule tests._ **2026-12-15:** implemented — `decideGoal` + `validateGoalAnswers` tests
      cover not_sure, default/explicit `"2025"`, null syllabus for everyday/not_sure, and no HSK 2.0
      value; passed.
- [x] Validation helpers reject unknown objective / horizon / handwriting / syllabus values and
      reject a syllabus supplied for a non-certification objective. _Verify: negative tests._
      **2026-12-15:** implemented — `validateGoalAnswers` tests cover unknown/missing values and the
      non-certification syllabus rejection; `decideGoal` throws `RangeError` on invalid input; passed.
- [x] Shared types add `LearningTrack = "fast_casual" | "standard_hsk"` and the new optional
      `PhaseGate` fields (Q4/Q11 approved 2026-12-15: `weeklyStudyHours?`, `syllabusPreference?`,
      `goalObjective?`, with raw answers `goalHorizon?` / `handwritingTolerance?` optional);
      `isPhaseGate` stays backward-compatible. _Verify: typecheck + existing fixtures._
      **2026-12-15:** implemented — `LearningTrack`, `GoalObjective`, `GoalHorizon`,
      `HandwritingTolerance`, `GoalAnswers`, `GoalDecision`, `GoalDecisionResponse` and optional
      `PhaseGate` fields in `packages/shared-types/src/index.ts`; root typecheck passed. **Fix pass
      (`2174e7f5`, 2026-12-15):** added closed union `GoalSyllabusPreference = "2025"` and narrowed
      `GoalAnswers.syllabusPreference`, `GoalDecision.syllabusPreference` and
      `PhaseGate.syllabusPreference` to it; `GoalProfile` in `LearnerTrackRepository` uses the
      shared union types; frontend `normalizeSyllabusPreference` (`887e2d7c`) narrows the
      shared-constants string to the closed union.
- [x] The module consumes the landed Epic 27 constants (`LEARNING_TRACKS`, `TRACK_SOURCES`,
      `isLearningTrack`) and introduces no new track value. _Verify: code review + test._
      **2026-12-15:** verified — `goal-router.js` imports `LEARNING_TRACKS` (and `HSK_SYLLABUSES`);
      `TRACK_SOURCES` / `isLearningTrack` are consumed on the write path (`GoalRouterService` /
      `LearnerTrackService`, Story 30-3); no new track value was introduced (`LearningTrack` is the
      two-value union).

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

- **Status**: completed — decision matrix, shared constants and typed shared fields landed 2026-12-15;
  36-row table test (30 `standard_hsk`, 6 `fast_casual`), not-sure/syllabus rules and validation
  negatives verified by the shared-constants suite (5 files / 42 tests passed); shared-types tsc,
  backend typecheck/lint and backend unit (84 files / 861 tests) passed after the fix pass; root
  typecheck passed; shared types narrowed in `2174e7f5` (2026-12-15)
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: 1a9bdfaa — `feat(story-30-1): add goal-router decision matrix and shared types`
  (types tightened in fix `2174e7f5` — `fix(story-30-3): tighten goal-router types and remove dead
export`; frontend narrowing in fix `887e2d7c`)
