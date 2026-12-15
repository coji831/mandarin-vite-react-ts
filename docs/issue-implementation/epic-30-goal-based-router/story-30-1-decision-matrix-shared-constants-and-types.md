---
purpose: "Implementation spec for story 30.1 — the pure shared goal-router module (option constants, timeline → hours table, decideGoal, validation) plus typed shared fields; exhaustive 36-row table test"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 30-1: Decision Matrix, Shared Constants and Types

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-1-decision-matrix-shared-constants-and-types.md`](../../business-requirements/epic-30-goal-based-router/story-30-1-decision-matrix-shared-constants-and-types.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — M1; unblocked for implementation (owner decisions Q1/Q2/Q3 and Q8 approved
> 2026-12-15 — owner approved the recommended default)

## Technical Scope

One pure shared module (proposed `packages/shared-constants/src/goal-router.js` + `index.d.ts`,
exported from `@mandarin/shared-constants`) holding the goal-router option constants, the timeline →
`weeklyStudyHours` table, `decideGoal(answers)` and validation helpers; typed shared fields in
`packages/shared-types/src/index.ts` (`LearningTrack` and the new optional `PhaseGate` fields). The
exhaustive 36-row table test proves AC1's determinism. No I/O, no route, no UI in this story.

Measured 2026-12-15: `packages/shared-constants/src/learning-tracks.js` already exports
`LEARNING_TRACKS` (`:12-15`), `LEARNING_TRACK_VALUES` (`:18`), `TRACK_SOURCES` (`:21-25`) and
`isLearningTrack` (`:34-36`); `packages/shared-constants/src/hsk-word-counts.js` exports
`HSK_SYLLABUSES` (`:19-22`) and `DEFAULT_HSK_SYLLABUS` (`:24`). The shared `PhaseGate`
(`packages/shared-types/src/index.ts:13-49`) has `track?: string | null` (`:20`) and no
`LearningTrack` type.

**Files:**

- `packages/shared-constants/src/goal-router.js` — **NEW**: option constants, `GOAL_STUDY_HOURS`,
  `decideGoal`, validation helpers
- `packages/shared-constants/src/index.js`, `index.d.ts` — update: export the new module + typings
- `packages/shared-constants/src/__tests__/goal-router.test.js` — **NEW**: exhaustive 36-row table
  test + syllabus gating + not-sure + validation negatives
- `packages/shared-types/src/index.ts` — update: `LearningTrack` and the new optional `PhaseGate`
  fields; `isPhaseGate` unchanged

## Implementation Details

### Approved constants (Q1/Q2/Q3 approved 2026-12-15 — owner approved the recommended default)

```js
// shape and values approved 2026-12-15
export const GOAL_OBJECTIVES = {
  CERTIFICATION: "certification",
  EVERYDAY: "everyday",
  NOT_SURE: "not_sure",
};
export const GOAL_HORIZONS = {
  WITHIN_3M: "within_3m",
  M3_TO_6M: "3_to_6m",
  M6_TO_12M: "6_to_12m",
  OPEN: "open",
};
export const HANDWRITING_TOLERANCES = { AVOID: "avoid", SOME: "some", WANT: "want" };
export const GOAL_STUDY_HOURS = { within_3m: 7, "3_to_6m": 5, "6_to_12m": 3, open: 2 }; // Q2 approved 2026-12-15
// decideGoal(answers) -> { track, weeklyStudyHours, syllabusPreference, goalObjective }
```

### Rule precedence (design spec §2; Q1 approved 2026-12-15)

1. `certification` → `standard_hsk` (all horizons/handwriting); syllabus preference surfaced (only
   `"2025"` (HSK 3.0) — Q3 approved 2026-12-15, option (a); never an unmodelled "HSK 2.0" choice).
2. `not_sure` → `standard_hsk`; intent `not_sure`; no syllabus surfaced.
3. `everyday`: `avoid` → `fast_casual`; `want` → `standard_hsk`; `some` → `fast_casual` when
   `horizon ∈ {within_3m, 3_to_6m}`, else `standard_hsk`.

Totals over 36 paths: 30 `standard_hsk`, 6 `fast_casual`.

## Architecture Integration

```
packages/shared-constants/learning-tracks.js (landed) ──► goal-router.js (30.1, pure)
packages/shared-constants/hsk-word-counts.js (landed) ──►  (HSK_SYLLABUSES for syllabus values)
        │
        ├──► apps/backend (30.3) recomputes decideGoal on submit — authoritative
        └──► apps/frontend (30.5) display/prefill only — never grants a track
```

## Technical Challenges & Solutions

**None yet** — this is a planned story. The known design constraint: the matrix must exist in exactly
one pure module so the client and server cannot drift; the backend recomputes and never trusts a
client-provided track.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — this story adds no endpoint; verified 2026-12-15: no goal-router route exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (16 modules, no
      `goal-router`) and `apps/frontend/src/features/` (15 features); shared-constants files named
      (`learning-tracks.js`, `hsk-word-counts.js`) exist
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — this
      story is pure data/constants; no storage claim
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (not yet run — story is `planned`):

| Check                                                             | Result            |
| ----------------------------------------------------------------- | ----------------- |
| Exhaustive 36-row table test (30 `standard_hsk`, 6 `fast_casual`) | not run (planned) |
| Not-sure rule + syllabus gating tests                             | not run (planned) |
| Validation negative tests                                         | not run (planned) |
| Typecheck with the extended shared types                          | not run (planned) |
