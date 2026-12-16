---
purpose: "Implementation spec for story 30.3 — goal-router backend module/API: validate + recompute the decision, write via LearnerTrackService.setTrack(..., goal_router, goalProfile) in one transaction, history row, same-value no-op"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 30-3: Goal-Router Backend API

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-3-goal-router-backend-api.md`](../../business-requirements/epic-30-goal-based-router/story-30-3-goal-router-backend-api.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — goal-router module and `POST /v1/goal-router/decisions` landed
> 2026-12-15 (`49989efd`); types tightened and dead export removed 2026-12-15 (`ed7210bd`);
> shared-types tsc, backend typecheck/lint and backend full unit 84 files / 861 tests passed;
> opt-in DB integration test passed 4/4 against the Neon dev branch 2026-12-15
> (`RUN_DB_WRITE_TESTS=1`)

## Technical Scope

A new backend module `apps/backend/src/modules/goal-router/` exposing
`POST /v1/goal-router/decisions` (`ROUTE_PATTERNS.goalRouterDecisions`) under `RequireAuthGuard`.
The service validates the answers against the shared constants (30.1), recomputes `decideGoal`, and
writes through `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)`
— the only track writer — inside the existing single `prisma.$transaction`.

Measured 2026-12-15 (after landing): `apps/backend/src/modules/` has **17** modules including
`goal-router`. `LearnerTrackService.setTrack(userId, track, source = TRACK_SOURCES.MANUAL,
goalProfile?)` is at
`apps/backend/src/modules/progression/services/LearnerTrackService.ts:42-47` (signature; default
source `:45`; `goalProfile` requires source `'goal_router'` at `:54-55`);
`LearnerTrackRepository.setTrack` is one `prisma.$transaction` (`:65`); the service is exported from
`ProgressionModule` (`nest/progression.module.ts:59`) and now also from the module barrel
(`apps/backend/src/modules/progression/index.ts:24-25`). `ROUTE_PATTERNS.goalRouterDecisions =
"/v1/goal-router/decisions"` (`packages/shared-constants/src/index.js:38`).

**Files:**

- `apps/backend/src/modules/goal-router/services/GoalRouterService.ts` — **NEW**: validate,
  recompute via shared `decideGoal`, narrow `syllabusPreference` via `toSyllabusPreferenceOrNull`
  (fix `ed7210bd`), call
  `LearnerTrackService.setTrack(..., GOAL_ROUTER, goalProfile)`, map the response
- `apps/backend/src/modules/goal-router/nest/goal-router-nest.controller.ts` — **NEW**:
  `@Controller("v1/goal-router")` + `@Post("decisions")` (`@HttpCode(200)`,
  `@UseGuards(RequireAuthGuard)`); 400 `VALIDATION_ERROR` / 500 `UPDATE_FAILED`
- `apps/backend/src/modules/goal-router/nest/goal-router.module.ts` — **NEW**: imports `GuardsModule`
  - `ProgressionModule`, provides `GoalRouterService` via `useFactory` + `@Inject(LearnerTrackService)`
- `apps/backend/src/modules/goal-router/types/index.ts` — **NEW**: `GoalDecisionResponseDto`,
  `GoalAnswersValidationError`; dead `GoalAnswerDto` removed in fix `ed7210bd`
- `apps/backend/src/modules/goal-router/index.ts` — **NEW**: barrel exports (`GoalRouterService`,
  `GoalAnswersValidationError`, `GoalDecisionResponseDto`; dead `GoalAnswerDto` removed in fix
  `ed7210bd`)
- `apps/backend/src/modules/progression/index.ts` — update: export `LearnerTrackService` and
  `GoalProfile` (`:24-25`)
- `apps/backend/src/modules/progression/services/LearnerTrackService.ts` — update: optional
  `goalProfile` parameter; rejects `goalProfile` with a source other than `goal_router` before any
  write
- `apps/backend/src/modules/progression/repositories/LearnerTrackRepository.ts` — update: optional
  `GoalProfile` upserted in the same `prisma.$transaction`; a same-track re-run upserts goal fields
  only and appends no history row; fix `ed7210bd` types `GoalProfile` fields with the shared union
  types (`GoalObjective`, `GoalHorizon`, `HandwritingTolerance`, `GoalSyllabusPreference`)
- `packages/shared-types/src/index.ts` — update (fix `ed7210bd`): closed
  `GoalSyllabusPreference = "2025"` union applied to `GoalAnswers`, `GoalDecision` and `PhaseGate`
- `apps/backend/src/modules/progression/services/__tests__/LearnerTrackService.test.ts` — update
  (fix `ed7210bd`): typed `GoalProfile` fixtures
- `packages/shared-constants/src/index.js`, `index.d.ts` — update:
  `ROUTE_PATTERNS.goalRouterDecisions = "/v1/goal-router/decisions"`
- `apps/backend/src/shared/docs/openapi.yaml` — update: `GoalRouterDecisionRequest` /
  `GoalRouterDecisionResponse`, `POST /v1/goal-router/decisions` (`:3148`), route/module header
  counts 57 paths / 17 modules
- `apps/backend/src/nest/app.module.ts` — update: register `GoalRouterModule` (`:102`)
- `apps/backend/src/modules/goal-router/**/__tests__/*.test.ts` — **NEW**: `GoalRouterService.test.ts`,
  `goal-router-nest.controller.test.ts`, `goal-router.module.test.ts` (plus the 30-2
  migration/OpenAPI tests in `modules/goal-router/__tests__/`)
- `apps/backend/src/modules/progression/{services,repositories}/__tests__/*.test.ts` — update: goal
  profile + source guard coverage
- `apps/backend/tests/integration/goal-router.test.ts` — **NEW**: opt-in DB integration test
  (`RUN_DB_WRITE_TESTS=1`; passed 4/4 on the Neon dev branch 2026-12-15)

## Implementation Details

### Implemented request / response

```jsonc
// POST /v1/goal-router/decisions  — ROUTE_PATTERNS.goalRouterDecisions = "/v1/goal-router/decisions"
// RequireAuthGuard; @HttpCode(200)
// body: { objective, horizon, handwriting, syllabusPreference? }
// 200:  { track, previousTrack, changed, weeklyStudyHours, syllabusPreference, goalObjective, historyEntryCreated }
// 400:  { code: "VALIDATION_ERROR", message: "Failed to validate goal answers" }
// 401:  AUTH_REQUIRED  · 403: INVALID_TOKEN (guard)  · 500: { code: "UPDATE_FAILED", message: "Failed to update learner track" }
```

- Validation: reject unknown objective/horizon/handwriting/syllabus values; reject a syllabus on a
  non-certification objective; default `"2025"` when omitted for certification; the server owns the
  hours mapping.
- The service recomputes `decideGoal` — it never trusts a client-provided track; extra keys are
  ignored by `validateGoalAnswers`.
- Write path:
  `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` → one
  `prisma.$transaction` upserts `PhaseGate` (track + goal fields) and inserts `LearnerTrackHistory`
  (`source = "goal_router"`, `previousTrack = null` for a first choice). `GoalProfile` carries
  `weeklyStudyHours`, `syllabusPreference`, `goalObjective`, `goalHorizon`, `handwritingTolerance`
  (never `track`).
- Same track re-run: `{ changed: false, historyEntryCreated: false }`, no history row; goal fields
  still upsert.
- "Not sure": `goalObjective = "not_sure"` (field name Q11 approved 2026-12-15),
  `track = "standard_hsk"`, `syllabusPreference: null`.
- Guests: no write endpoint (401 `AUTH_REQUIRED`; invalid token 403 `INVALID_TOKEN`).

## Architecture Integration

```
GoalRouterNestController (v1/goal-router, POST decisions — RequireAuthGuard)
  → GoalRouterService.validateGoalAnswers + shared decideGoal (30.1)
  → LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)   [ProgressionModule]
      → LearnerTrackRepository.setTrack — ONE prisma.$transaction:
            upsert PhaseGate (track + goal fields) + insert LearnerTrackHistory (source="goal_router")
  → GoalDecisionResponse (server authoritative; historyEntryCreated = changed)
```

## Technical Challenges & Solutions

**Problem:** `LearnerTrackService.setTrack` defaults `source` to `"manual"`, so an omitted source
would misattribute every router write in `LearnerTrackHistory`. **Solution:** `GoalRouterService`
passes `TRACK_SOURCES.GOAL_ROUTER` explicitly; `LearnerTrackService.setTrack` rejects a `goalProfile`
with any other source before any write (`LearnerTrackService.ts:54-55`), and repository/service tests
assert the source and payload.

**Problem:** `LearnerTrackService` was exported only from `ProgressionModule`, not from the
progression module barrel, and the dev loop (`tsx`/esbuild) emits no decorator metadata. **Solution:**
added `LearnerTrackService` + `GoalProfile` to
`apps/backend/src/modules/progression/index.ts:24-25`; `GoalRouterModule` imports `ProgressionModule`
and `GuardsModule` and constructs `GoalRouterService` via `useFactory` + `@Inject(LearnerTrackService)`;
`goal-router.module.test.ts` resolves the wiring.

**Problem:** a same-track re-run must not append a history row, while the goal fields must still be
updated atomically with the track. **Solution:** `LearnerTrackRepository.setTrack` detects
`previousTrack === track` inside the single `prisma.$transaction`; when a `goalProfile` is supplied
it upserts the five goal fields only (`update: goalFields`, `create: { userId, track, ...goalFields }`)
and appends no `LearnerTrackHistory` row; `historyEntryCreated` mirrors `changed`.

**Problem:** the opt-in DB integration test needs a writable database and no dedicated test DB is
available (`.env.local` points at the shared Neon dev branch). **Solution:** under the owner
direction (2026-12-15) the migration was applied to the Neon **dev** branch (isolated from prod)
with `prisma migrate deploy` only, and
`apps/backend/tests/integration/goal-router.test.ts` (gated on `RUN_DB_WRITE_TESTS=1`) was run
there — 4/4 passed; synthetic rows were removed in `afterAll` (verified 0 leftover rows).

**Problem (fix `ed7210bd`):** the goal profile and shared types carried loose `string` fields, the
backend goal-router types/barrel exported a dead `GoalAnswerDto`, and the `it.each` title
hard-coded "everyday" while interpolating all three answers. **Solution:** added
`GoalSyllabusPreference = "2025"` and narrowed `GoalAnswers` / `GoalDecision` / `PhaseGate` /
`GoalProfile` to closed union types; `GoalRouterService` maps the decision syllabus through
`toSyllabusPreferenceOrNull`; removed `GoalAnswerDto`; corrected the `it.each` title to
`"recomputes %s/%s/%s → %s with %i hours"`. `GoalRouterService.test.ts` has **9 `it` blocks
expanding to 14 test cases**. Shared-types tsc, backend typecheck/lint and backend unit 84 files /
861 tests passed.

Extracted practice:
[Single-Source Decision Matrix](../../knowledge-base/practices/single-source-decision-matrix.md) —
the server validates and recomputes from the one shared matrix and never trusts a client-provided
track.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`) with
      `@Post("decisions")` (`goal-router-nest.controller.ts:41`) under `@Controller("v1/goal-router")`;
      existing `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`) exists; OpenAPI path at
      `openapi.yaml:3148`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules,
      including `goal-router`) and `apps/frontend/src/features/` (**16** features, including
      `goal-router`)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — track,
      goal fields and history are Postgres via Prisma (`schema.prisma:279-286,312-321`); the
      repository runs one `prisma.$transaction` (`LearnerTrackRepository.ts:65`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Verification (2026-12-15):

| Check                                                                                         | Result                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared-types tsc                                                                              | passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                                                                                    |
| Backend typecheck / lint                                                                      | passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                                                                                    |
| Backend full unit suite (`npm test --workspace=@mandarin/backend`)                            | 84 files / 861 tests passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                                                               |
| Unit tests: validation, recompute, syllabus rule, not-sure, client-track ignored              | pass — `GoalRouterService.test.ts` (9 `it` blocks / 14 test cases) + controller HTTP tests                                                                                                                                                                                                                                                                      |
| Same-value re-run → `changed: false`, no history row; goal fields upsert                      | pass — `LearnerTrackRepository.test.ts` + `GoalRouterService.test.ts`                                                                                                                                                                                                                                                                                           |
| Guest auth rejection / invalid token                                                          | pass — 401 `AUTH_REQUIRED` / 403 `INVALID_TOKEN`, no write (hermetic HTTP tests)                                                                                                                                                                                                                                                                                |
| Module wiring (`LearnerTrackService` reachable)                                               | pass — `goal-router.module.test.ts`; progression barrel exports `LearnerTrackService` + `GoalProfile`                                                                                                                                                                                                                                                           |
| OpenAPI contract (path matches `ROUTE_PATTERNS`, schemas, closed option sets)                 | pass — `goal-router-openapi.test.ts`                                                                                                                                                                                                                                                                                                                            |
| DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`) — `tests/integration/goal-router.test.ts` | **passed 4/4** against the Neon dev branch 2026-12-15 — first commit writes track + goal fields + one `goal_router` history row; same-track re-run updates goal fields, `changed: false`, no history row; real switch appends a second `goal_router` row; "not sure" stores `goalObjective: "not_sure"` with `track: "standard_hsk"`; synthetic rows cleaned up |
| Regression: `tests/integration/learner-track.test.ts` (`RUN_DB_WRITE_TESTS=1`)                | **passed 1/1** on the Neon dev branch 2026-12-15 — first choice appends one row, repeat no-ops, switch appends one row; `PhaseGate.track`/`currentPhase` read back correctly                                                                                                                                                                                    |
| Nest progression HTTP integration (`quiz-progression-parity.test.ts -t progression`)          | **passed 41/41** on the Neon dev branch 2026-12-15 — includes `GET /v1/progression/phase-gate` authed full-row read and guest/write guards; test users cleaned up                                                                                                                                                                                               |
| App-level read after goal-router commit                                                       | **passed** — `ProgressionService.getOrCreatePhaseGate` returns the full `PhaseGate` row with `track` + all five goal fields after a goal-router commit (synthetic user cleaned up)                                                                                                                                                                              |

## Implementation Status

- **Status**: completed — implementation landed 2026-12-15 (`49989efd`); types tightened and dead
  export removed in fix `ed7210bd` (2026-12-15); unit/controller/module/HTTP and OpenAPI tests pass
  (backend 84 files / 861 tests); the opt-in DB integration test passed 4/4 against the Neon dev
  branch 2026-12-15 (`RUN_DB_WRITE_TESTS=1`; synthetic rows cleaned up).
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: 49989efd — `feat(story-30-3): add goal-router decisions API`
  (fix: `ed7210bd` — `fix(story-30-3): tighten goal-router types and remove dead export`)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
