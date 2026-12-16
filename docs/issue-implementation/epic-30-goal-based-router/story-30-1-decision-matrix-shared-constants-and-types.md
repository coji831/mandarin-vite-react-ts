---
purpose: "Implementation spec for story 30.1 — the pure shared goal-router module (option constants, timeline → hours table, decideGoal, validation) plus typed shared fields; exhaustive 36-row table test"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 30-1: Decision Matrix, Shared Constants and Types

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-1-decision-matrix-shared-constants-and-types.md`](../../business-requirements/epic-30-goal-based-router/story-30-1-decision-matrix-shared-constants-and-types.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — implementation landed 2026-12-15 (`610cd825`); 36-row table test (30
> `standard_hsk`, 6 `fast_casual`), rule/validation tests and shared types verified; shared-constants
> suite 5 files / 42 tests passed; shared types narrowed to closed unions in fix `ed7210bd`;
> shared-types tsc, backend typecheck/lint and backend unit 84 files / 861 tests passed; root
> typecheck passed

## Technical Scope

One pure shared module (`packages/shared-constants/src/goal-router.js` + `index.d.ts`, exported from
`@mandarin/shared-constants`) holding the goal-router option constants, the timeline →
`weeklyStudyHours` table, `decideGoal(answers)` and validation helpers; typed shared fields in
`packages/shared-types/src/index.ts` (`LearningTrack`, `GoalObjective`, `GoalHorizon`,
`HandwritingTolerance`, `GoalAnswers`, `GoalDecision`, `GoalDecisionResponse` and the extended
optional `PhaseGate` fields). The exhaustive 36-row table test proves AC1's determinism. No I/O, no
route, no UI in this story.

Measured 2026-12-15: `packages/shared-constants/src/learning-tracks.js` exports `LEARNING_TRACKS`
(`:12-15`), `LEARNING_TRACK_VALUES` (`:18`), `TRACK_SOURCES` (`:21-25`), `TRACK_SOURCE_VALUES`
(`:28`) and `isLearningTrack` (`:34-36`); `packages/shared-constants/src/hsk-word-counts.js`
exports `HSK_SYLLABUSES` and `DEFAULT_HSK_SYLLABUS`. `goal-router.js` imports `LEARNING_TRACKS` and
`HSK_SYLLABUSES`, and `GOAL_ROUTER_SYLLABUSES` derives its one `"2025"` value from `HSK_SYLLABUSES`.

**Files:**

- `packages/shared-constants/src/goal-router.js` — **NEW**: option constants + `*_VALUES` arrays,
  `GOAL_STUDY_HOURS`, `GOAL_ROUTER_SYLLABUSES` / `GOAL_ROUTER_SYLLABUS_VALUES` /
  `DEFAULT_GOAL_ROUTER_SYLLABUS`, `isGoalObjective` / `isGoalHorizon` / `isHandwritingTolerance` /
  `isGoalSyllabus`, `validateGoalAnswers`, `decideGoal`
- `packages/shared-constants/src/index.js`, `index.d.ts` — update: export the new module + typings
  (the `ROUTE_PATTERNS.goalRouterDecisions` key was added in Story 30-3)
- `packages/shared-constants/src/__tests__/goal-router.test.js` — **NEW**: exhaustive 36-row table
  test + syllabus gating + not-sure + validation negatives + determinism + barrel re-export
- `packages/shared-types/src/index.ts` — update: `LearningTrack`, `GoalObjective`, `GoalHorizon`,
  `HandwritingTolerance`, `GoalAnswers`, `GoalDecision`, `GoalDecisionResponse`, and optional
  `PhaseGate` fields (`weeklyStudyHours?`, `syllabusPreference?`, `goalObjective?`,
  `goalHorizon?`, `handwritingTolerance?`); `isPhaseGate` unchanged. Fix `ed7210bd` adds
  `GoalSyllabusPreference = "2025"` and narrows `syllabusPreference` on `GoalAnswers`,
  `GoalDecision` and `PhaseGate` to that union.

## Implementation Details

### Built constants (Q1/Q2/Q3 approved 2026-12-15 — owner approved the recommended default)

```js
export const GOAL_OBJECTIVES = Object.freeze({
  CERTIFICATION: "certification",
  EVERYDAY: "everyday",
  NOT_SURE: "not_sure",
});
export const GOAL_HORIZONS = Object.freeze({
  WITHIN_3M: "within_3m",
  M3_TO_6M: "3_to_6m",
  M6_TO_12M: "6_to_12m",
  OPEN: "open",
});
export const HANDWRITING_TOLERANCES = Object.freeze({ AVOID: "avoid", SOME: "some", WANT: "want" });
export const GOAL_STUDY_HOURS = Object.freeze({
  within_3m: 7,
  "3_to_6m": 5,
  "6_to_12m": 3,
  open: 2,
});
export const GOAL_ROUTER_SYLLABUSES = Object.freeze({ HSK_2025: HSK_SYLLABUSES.HSK_2025 }); // "2025" only
// validateGoalAnswers(input) -> { valid, value } | { valid: false, errors }
// decideGoal(answers) -> { track, weeklyStudyHours, syllabusPreference, goalObjective }
```

`validateGoalAnswers` normalizes `syllabusPreference` to `"2025"` for certification when omitted,
nulls it for everyday/not_sure, rejects a syllabus on a non-certification objective, and ignores
extra keys (including a client-provided `track`). `decideGoal` validates first and throws
`RangeError` with the joined messages on invalid input; it has no I/O.

### Rule precedence (design spec §2; Q1 approved 2026-12-15)

1. `certification` → `standard_hsk` (all horizons/handwriting); syllabus preference surfaced (only
   `"2025"` (HSK 3.0) — Q3 approved 2026-12-15, option (a); never an unmodelled "HSK 2.0" choice).
2. `not_sure` → `standard_hsk`; intent `not_sure`; no syllabus surfaced.
3. `everyday`: `avoid` → `fast_casual`; `want` → `standard_hsk`; `some` → `fast_casual` when
   `horizon ∈ {within_3m, 3_to_6m}`, else `standard_hsk`.

Totals over 36 paths: 30 `standard_hsk`, 6 `fast_casual`.

## Architecture Integration

```
packages/shared-constants/src/learning-tracks.js (landed) ──► goal-router.js (30.1, pure)
packages/shared-constants/src/hsk-word-counts.js (landed) ──►  (HSK_SYLLABUSES for syllabus values)
        │
        ├──► apps/backend/src/modules/goal-router/GoalRouterService.ts (30.3) recomputes decideGoal — authoritative
        └──► apps/frontend/src/features/goal-router (30.5) display/prefill only — never grants a track
```

## Technical Challenges & Solutions

**Problem:** the matrix must exist in exactly one pure module so the client (display/prefill) and
server (authoritative recompute) cannot drift, while the closed option sets and syllabus default
must match the owner decisions. **Solution:** `goal-router.js` is the single pure module — closed
option arrays + `validateGoalAnswers` + `decideGoal` — re-exported through the
`@mandarin/shared-constants` barrel; `GOAL_ROUTER_SYLLABUSES` derives from `HSK_SYLLABUSES` so only
the modelled `"2025"` exists; no second copy exists in component/service code. Extracted practice:
[Single-Source Decision Matrix](../../knowledge-base/practices/single-source-decision-matrix.md).

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — this story adds no endpoint; verified 2026-12-15: the `ROUTE_PATTERNS` key
      `goalRouterDecisions` (`"/v1/goal-router/decisions"`) landed in 30-3 (`index.js:38`); no other
      goal-router route exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules,
      including `goal-router`) and `apps/frontend/src/features/` (**16** features, including
      `goal-router`); shared-constants files named (`learning-tracks.js`, `hsk-word-counts.js`,
      `goal-router.js`) exist
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — this
      story is pure data/constants; no storage claim
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Verification (2026-12-15):

| Check                                                             | Result                                                                                               |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm test --workspace=@mandarin/shared-constants`                 | 5 files / 42 tests passed, exit 0 (includes `goal-router.test.js`)                                   |
| Exhaustive 36-row table test (30 `standard_hsk`, 6 `fast_casual`) | pass — all 36 rows + determinism across the full 3 × 4 × 3 space                                     |
| Not-sure rule + syllabus gating tests                             | pass — not_sure → standard_hsk + intent; only `"2025"`; null otherwise                               |
| Validation negative tests                                         | pass — unknown/missing values and non-certification syllabus rejected                                |
| Barrel re-export + typecheck with the extended shared types       | pass — re-export test; root `npm run typecheck` passed; shared-types tsc passed after fix `ed7210bd` |
| Backend gates after fix (`ed7210bd`, 2026-12-15)                  | shared-types tsc passed; backend typecheck/lint passed; backend unit 84 files / 861 tests passed     |

## Implementation Status

- **Status**: completed — implementation landed 2026-12-15; all six ACs verified by code + tests
  (shared-constants suite 5 files / 42 tests passed; shared-types tsc, backend typecheck/lint and
  backend unit 84 files / 861 tests passed after fix `ed7210bd`; root typecheck passed)
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: 610cd825 — `feat(story-30-1): add goal-router decision matrix and shared types`
  (types tightened in fix `ed7210bd` — `fix(story-30-3): tighten goal-router types and remove dead
export`; frontend narrowing in fix `b00fa4d5`)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
