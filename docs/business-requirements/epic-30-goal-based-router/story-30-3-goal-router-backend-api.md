---
purpose: "Story 30.3 — the goal-router backend API: validate and recompute the decision, write through LearnerTrackService.setTrack with source goal_router in one transaction, history row, same-value no-op"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 30.3: Goal-Router Backend API

**Last Updated:** December 15, 2026

## Description

**As a** registered learner,
**I want** my goal answers validated, recomputed server-side and written through
`LearnerTrackService.setTrack` with `source = "goal_router"`,
**So that** my track and the switch history are recorded authoritatively.

## Business Value

Epic 27 landed the track substrate and named `LearnerTrackService.setTrack` the only writer
(`apps/backend/src/modules/progression/services/LearnerTrackService.ts:22-52` at planning; after
this story's goal-profile addition `setTrack` is `:42-62`). Before this story no
route read or wrote `track` and no `goal-router` backend module existed (measured at planning,
2026-12-15: 16 modules, none goal-router). This story adds the commit path: the implemented decision
endpoint `POST /v1/goal-router/decisions` (`ROUTE_PATTERNS.goalRouterDecisions`), which validates
answers against the shared constants, recomputes `decideGoal`, and writes once (landed 2026-12-15,
`71e521a2`; module count is now 17 including `goal-router`).

Two traps make this non-trivial. First, `setTrack(userId, track, source = TRACK_SOURCES.MANUAL)`
defaults `source` to `"manual"` — the router **must** pass `TRACK_SOURCES.GOAL_ROUTER`
(`"goal_router"`), or every router write is misattributed in `LearnerTrackHistory`. Second,
`LearnerTrackRepository.setTrack` runs one `prisma.$transaction` (`LearnerTrackRepository.ts:65`, transaction `:71`)
that upserts `PhaseGate` and inserts the history row; the goal-profile payload must join that
transaction to stay atomic. The service is exported from `ProgressionModule`
(`nest/progression.module.ts:59`), not from the `progression` module barrel (`index.ts:20-21` at
planning) — a micro-task makes it reachable from the new module. _(Pre-change history: Story 30-3
added the barrel export — `index.ts:24`, block `:22-25`.)_ The owner decisions affecting this story are
APPROVED (2026-12-15): Q4 storage option A1, Q10 no router guard, Q11 field name `goalObjective`;
this story is **M1**, unblocked for implementation (Q8) and green on Epic 27's landed substrate.

## Acceptance Criteria

- [x] A backend module (proposed `goal-router`; does not exist today) exposes the proposed decision
      endpoint (proposed `POST /v1/goal-router/decisions`, declared in `ROUTE_PATTERNS` when
      implemented) under
      `RequireAuthGuard`; the route key is declared in `ROUTE_PATTERNS`
      (`packages/shared-constants/src/index.js`) and documented in OpenAPI in the same change.
      _Verify: `ROUTE_PATTERNS` diff + controller test + OpenAPI._ **2026-12-15:** implemented —
      `apps/backend/src/modules/goal-router/` (`GoalRouterService`, controller, module, barrel),
      `ROUTE_PATTERNS.goalRouterDecisions = "/v1/goal-router/decisions"` (`index.js:38`),
      `@Post("decisions")` + `@HttpCode(200)` + `@UseGuards(RequireAuthGuard)`; OpenAPI documents the
      endpoint (`openapi.yaml:3148`); controller + OpenAPI tests pass.
- [x] The service validates answers against the shared constants, recomputes `decideGoal` (never
      trusts a client-provided track), enforces the syllabus rule (certification only; default
      `"2025"`), and rejects unknown values with a structured validation error. _Verify: unit + HTTP
      tests._ **2026-12-15:** verified — `GoalRouterService.test.ts` + controller HTTP tests cover
      validation, recompute, syllabus rule, a client-provided `track` being ignored, and 400
      `VALIDATION_ERROR` (`"Failed to validate goal answers"`); passed. **Fix pass (`2174e7f5`,
      2026-12-15):** dead `GoalAnswerDto` export removed; `GoalSyllabusPreference = "2025"` and
      closed union types applied to `GoalProfile` / response mapping; `it.each` title corrected;
      `GoalRouterService.test.ts` has 9 `it` blocks expanding to 14 test cases; shared-types tsc,
      backend typecheck/lint and backend unit (84 files / 861 tests) passed.
- [x] The write goes through
      `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` — the
      only track writer — in the single `prisma.$transaction` that upserts `PhaseGate` (track + goal
      fields) and inserts
      `LearnerTrackHistory`; the history row has `source = "goal_router"` and `previousTrack = null`
      for a first choice. _Verify: unit test + DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`)._
      **Verified against the Neon dev branch (2026-12-15):** code implemented and unit-tested
      (repository/service tests assert the explicit `TRACK_SOURCES.GOAL_ROUTER` source, goal fields
      in the same transaction, and the history payload); the opt-in DB integration test
      `apps/backend/tests/integration/goal-router.test.ts` ran with `RUN_DB_WRITE_TESTS=1` and passed
      4/4 — first commit writes track + all five goal fields and one `goal_router` history row
      (`previousTrack = null`), a same-track re-run updates goal fields with no history row, a real
      switch appends a second `goal_router` row with `previousTrack`, and "not sure" stores
      `goalObjective = "not_sure"` with `track = "standard_hsk"`; synthetic test rows cleaned up.
- [x] A same-value re-run returns `{ changed: false }` and appends no history row; the goal fields
      still upsert. _Verify: test._ **2026-12-15:** verified —
      `LearnerTrackRepository.test.ts` (goal fields upserted, no history row) and
      `GoalRouterService.test.ts` (`changed: false`, `historyEntryCreated: false`); passed.
- [x] "Not sure" writes `goalObjective = "not_sure"` with `track = "standard_hsk"`. _Verify: test._
      **2026-12-15:** verified — `GoalRouterService.test.ts` asserts `goalObjective: "not_sure"`,
      `track: "standard_hsk"`, `syllabusPreference: null`; passed.
- [x] `LearnerTrackService` is reachable from the new module (add the barrel export or inject via
      `ProgressionModule`). _Verify: module wiring test._ **2026-12-15:** verified —
      `apps/backend/src/modules/progression/index.ts:24-25` exports `LearnerTrackService` and
      `GoalProfile`; `GoalRouterModule` injects it via `useFactory`; `goal-router.module.test.ts`
      resolves controller + service + `LearnerTrackService`; passed.
- [x] Guests get no write endpoint (auth rejection). _Verify: HTTP test._ **2026-12-15:** verified —
      hermetic HTTP tests: guest without token → 401 `AUTH_REQUIRED`, invalid token → 403
      `INVALID_TOKEN`, no write happens; passed.

## Business Rules

1. **`setTrack` is the only track writer.** The goal-router passes `TRACK_SOURCES.GOAL_ROUTER`
   explicitly; it never writes `PhaseGate.track` directly.
2. **The server recomputes and is authoritative.** No client-provided track is accepted.
3. **One transaction, one write.** The history row and the goal fields share the `setTrack`
   transaction.
4. **`null` means not chosen** and is never defaulted; history is append-only.
5. **Proposed endpoint only.** The endpoint is not in `ROUTE_PATTERNS` until this story declares it.
6. **Guest writes are not accepted** — guest commit is frontend local only (Story 30.4).

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.1: Decision Matrix, Shared Constants and Types** _(link to [`story-30-1-decision-matrix-shared-constants-and-types.md`](story-30-1-decision-matrix-shared-constants-and-types.md))_ (Predecessor — shared constants and `decideGoal`)
- **Story 30.2: Storage Migration, Shared Type and OpenAPI** _(link to [`story-30-2-storage-migration-shared-type-and-openapi.md`](story-30-2-storage-migration-shared-type-and-openapi.md))_ (Predecessor — the columns this endpoint writes)
- **Story 30.4: Guest and Session-Boundary Semantics** _(link to [`story-30-4-guest-and-session-boundary-semantics.md`](story-30-4-guest-and-session-boundary-semantics.md))_ (Related — guest has no server write)
- **Story 30.5: Goal-Router Wizard Surface** _(link to [`story-30-5-goal-router-wizard-surface.md`](story-30-5-goal-router-wizard-surface.md))_ (Consumer — the confirm CTA)
- **Implementation 30.3** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-3-goal-router-backend-api.md`](../../issue-implementation/epic-30-goal-based-router/story-30-3-goal-router-backend-api.md))_ (Mirrored implementation record)
- **Story 27.3: Learner Track and History** _(link to [`../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md`](../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md))_ (Dependency — `LearnerTrackService.setTrack`, `LearnerTrackHistory`)

## Implementation Status

- **Status**: completed — goal-router module and `POST /v1/goal-router/decisions` landed 2026-12-15
  (`71e521a2`), types tightened and dead export removed 2026-12-15 (`2174e7f5`); shared-types tsc,
  backend typecheck/lint and backend unit 84 files / 861 tests passed; opt-in DB integration test
  `apps/backend/tests/integration/goal-router.test.ts` passed 4/4 against the Neon dev branch
  2026-12-15 (`RUN_DB_WRITE_TESTS=1`; synthetic rows cleaned up)
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: 71e521a2 — `feat(story-30-3): add goal-router decisions API`
  (fix: `2174e7f5` — `fix(story-30-3): tighten goal-router types and remove dead export`)
