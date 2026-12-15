---
purpose: "One pure shared decision matrix — the client displays and pre-fills from it, the server validates and recomputes from the same module and never trusts a client-provided track"
status: active
last-verified: 2026-12-15
type: guide
---

# Single-Source Decision Matrix: Client Displays, Server Recomputes

**Category:** Architecture / Shared Constants
**Last Updated:** December 15, 2026
**Difficulty:** Intermediate

## Problem

Epic 30's goal router maps three answers (`objective`, `horizon`, `handwriting`) onto one of two
learning tracks plus a `weeklyStudyHours` target and an optional syllabus preference. Both sides need
the mapping: the React wizard shows the derived track and hours while the learner answers, and the
Nest endpoint writes the track and goal fields to the learner record. Two independent implementations
drift — the wizard shows one track, the server writes another — and a `track` computed by the client
and POSTed to the server is untrusted input.

## Root Cause

- **Two runtimes need the same rule.** Frontend and backend cannot import each other's application
  code — only the shared workspace packages (`@mandarin/shared-constants`, `@mandarin/shared-types`).
- **The rule has closed option sets plus approved exceptions.** 3 objectives × 4 horizons × 3
  handwriting tolerances = 36 paths; `not_sure` routes to `standard_hsk` with
  `goalObjective = "not_sure"`; everyday + handwriting `some` is `fast_casual` only for a horizon of
  `within_3m` or `3_to_6m`; the syllabus preference is allowed only for `certification` and only the
  modelled `"2025"` value (`HSK_SYLLABUSES` has no "HSK 2.0").
- **A client-provided track skips validation.** Accepting a POSTed `track` would let stale or tampered
  input write a result the matrix never produces and bypass the validation of unknown option strings.

## Solution

One pure module in the shared workspace package — `packages/shared-constants/src/goal-router.js`,
exported from `@mandarin/shared-constants` with typings in `index.d.ts`:

- **Frozen option constants and value arrays** — `GOAL_OBJECTIVES`, `GOAL_HORIZONS`,
  `HANDWRITING_TOLERANCES`, the `GOAL_STUDY_HOURS` timeline table (`within_3m` 7 / `3_to_6m` 5 /
  `6_to_12m` 3 / `open` 2), and `GOAL_ROUTER_SYLLABUSES` derived from `HSK_SYLLABUSES` (one `"2025"`
  value; never an unmodelled "HSK 2.0").
- **`validateGoalAnswers(input)`** — validates raw answers at the boundary against the closed sets;
  `syllabusPreference` is allowed only for `certification` and defaults to `"2025"`; any extra key
  (including `track`) is ignored and can never influence the result.
- **`decideGoal(answers)`** — validates, then returns
  `{ track, weeklyStudyHours, syllabusPreference, goalObjective }`.

**Client — display/prefill only.** `apps/frontend/src/features/goal-router/hooks/useGoalRouter.ts`
calls `decideGoal` to render the derived values. It never posts a client-computed track; the
registered path posts the raw answers to `POST /v1/goal-router/decisions`
(`ROUTE_PATTERNS.goalRouterDecisions`) and renders the server response as authoritative.

**Server — validate and recompute.** `apps/backend/src/modules/goal-router/services/GoalRouterService.ts`
calls `validateGoalAnswers(input)` (invalid answers throw before any write → 400 `VALIDATION_ERROR`),
recomputes with the same `decideGoal`, and writes `decision.track` through the sole track writer
`LearnerTrackService.setTrack(userId, decision.track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)`. That
service defaults `source` to `"manual"`, so the caller passes `TRACK_SOURCES.GOAL_ROUTER` explicitly,
and `setTrack` rejects a `goalProfile` with any other source.

**Proof.** An exhaustive 36-row table test in
`packages/shared-constants/src/__tests__/goal-router.test.js` writes all 36 approved cells out
literally (30 `standard_hsk`, 6 `fast_casual`) and asserts determinism over the full 3 × 4 × 3 space,
so a rule or option-set change cannot silently follow the implementation. Backend unit/controller
tests cover the recompute and validation, and the opt-in DB integration test (`RUN_DB_WRITE_TESTS=1`,
`tests/integration/goal-router.test.ts`) asserts the `LearnerTrackHistory` row with
`source = "goal_router"`.

## Impact

- One place to change an option set or a rule; the client display and the server write cannot
  disagree because the server is authoritative and the client re-renders its response.
- A client-provided `track` is ignored at the boundary; invalid or out-of-set answers fail with 400
  before any write.
- The typed shared unions (`GoalObjective`, `GoalHorizon`, `HandwritingTolerance`,
  `GoalSyllabusPreference`) keep both ends narrowed to the same closed sets
  (`packages/shared-types/src/index.ts`); the frontend storage narrows the shared matrix's loose
  syllabus string with `normalizeSyllabusPreference`.
- Extracted from Epic 30 (Stories 30.1 and 30.3, 2026-12-15). The shape fits any duplicated
  client/server rule (placement, quota, thresholds): one pure shared function, the client displays,
  the server recomputes.

## Alternatives

- **Client computes and POSTs the track** — rejected: untrusted input; unknown answers or stale
  client code would write a track the matrix never produces.
- **Server-only implementation** — rejected: the wizard cannot show the derived track and hours until
  after submit; the display becomes a round-trip.
- **Duplicate the matrix on both sides with a parity test** — rejected: two sources of truth, and a
  parity test catches only the rows somebody remembered to test.
- **Put the matrix in `@mandarin/shared-types`** — rejected: its role is shared TypeScript types (plus
  the phase-gate type guards); `@mandarin/shared-constants` is the existing home for shared closed
  sets (`LEARNING_TRACKS`, `TRACK_SOURCES`, `HSK_SYLLABUSES`) and is already imported by both apps.

See also: [Story 30-1 implementation](../../issue-implementation/epic-30-goal-based-router/story-30-1-decision-matrix-shared-constants-and-types.md),
[Story 30-3 implementation](../../issue-implementation/epic-30-goal-based-router/story-30-3-goal-router-backend-api.md),
[Epic 30 — Goal-Based Router](../../issue-implementation/epic-30-goal-based-router/README.md),
[Epic 30 design spec](../../issue-implementation/epic-30-goal-based-router/design-spec.md).
