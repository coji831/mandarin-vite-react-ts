---
purpose: "Implementation spec for story 30.3 — goal-router backend module/API: validate + recompute the decision, write via LearnerTrackService.setTrack(..., goal_router, goalProfile) in one transaction, history row, same-value no-op"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 30-3: Goal-Router Backend API

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-3-goal-router-backend-api.md`](../../business-requirements/epic-30-goal-based-router/story-30-3-goal-router-backend-api.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — M1; unblocked for implementation (Q8 approved 2026-12-15); green on Epic 27's
> landed substrate

## Technical Scope

A new backend module (proposed `goal-router`; does not exist today) exposing the proposed decision
endpoint (proposed `POST /v1/goal-router/decisions`, not in `ROUTE_PATTERNS`) under
`RequireAuthGuard`.
The service validates the answers against the shared constants (30.1), recomputes `decideGoal`,
and writes through
`LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` — the only
track writer — inside the existing single `prisma.$transaction`.

Measured 2026-12-15: `apps/backend/src/modules/` has 16 modules, none goal-router.
`LearnerTrackService.setTrack(userId, track, source = TRACK_SOURCES.MANUAL)` is at
`apps/backend/src/modules/progression/services/LearnerTrackService.ts:38-51` (default source `:41`);
`LearnerTrackRepository.setTrack` is one `prisma.$transaction`
(`LearnerTrackRepository.ts:43-44`); the service is exported from `ProgressionModule`
(`nest/progression.module.ts:59`), not from `index.ts:20-21`. `ROUTE_PATTERNS` has no goal-router
route.

**Files:**

- `apps/backend/src/modules/goal-router/` — **NEW** module (controller, service, validation DTOs,
  index) — folder and class names fixed at implementation
- `apps/backend/src/modules/progression/nest/progression.module.ts` — update if needed (service is
  already exported at `:59`)
- `apps/backend/src/modules/progression/index.ts` — update: export `LearnerTrackService` (micro-task;
  `:20-21` currently exports `ProgressionService` and `ProgressionRepository` only)
- `apps/backend/src/modules/progression/services/LearnerTrackService.ts` — update: optional
  `goalProfile` parameter joining the existing transition (recommended path)
- `apps/backend/src/modules/progression/repositories/LearnerTrackRepository.ts` — update: upsert the
  goal fields in the same `prisma.$transaction` when a profile is supplied
- `packages/shared-constants/src/index.js` — update: add the goal-router route key once the endpoint
  name is set at implementation
- `apps/backend/src/shared/docs/openapi.yaml` — update: document the endpoint
- `apps/backend/src/nest/app.module.ts` — update: register the new module
- unit tests (`__tests__`) + DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`) — **NEW**

## Implementation Details

### Proposed request / response

```jsonc
// POST /v1/goal-router/decisions  — PROPOSED, not in ROUTE_PATTERNS, not implemented
// body: { objective, horizon, handwriting, syllabusPreference? }
// 200:  { track, previousTrack, changed, weeklyStudyHours, syllabusPreference, goalObjective, historyEntryCreated }
```

- Validation: reject unknown objective/horizon/handwriting/syllabus values; reject a syllabus on a
  non-certification objective; default `"2025"` when omitted for certification; the server owns the
  hours mapping.
- The service recomputes `decideGoal` — it never trusts a client-provided track.
- Write path:
  `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` → one
  `prisma.$transaction` upserts `PhaseGate` (track + goal fields) and inserts `LearnerTrackHistory`
  (`source = "goal_router"`, `previousTrack = null` for a first choice).
- Same track re-run: `{ changed: false }`, no history row; goal fields still upsert.
- "Not sure": `goalObjective = "not_sure"` (field name Q11 approved 2026-12-15),
  `track = "standard_hsk"`.
- Guests: no write endpoint (auth rejection).

## Architecture Integration

```
GoalRouterController (v1/goal-router, proposed)
  → GoalRouterService.validate + shared decideGoal (30.1)
  → LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)   [ProgressionModule]
      → LearnerTrackRepository.setTrack — ONE prisma.$transaction:
            upsert PhaseGate (track + goal fields) + insert LearnerTrackHistory (source="goal_router")
  → response resolves the decision (server authoritative)
```

## Technical Challenges & Solutions

**None yet** — this is a planned story. Known traps recorded in the design spec: the `source`
default (`"manual"`) must be overridden with `TRACK_SOURCES.GOAL_ROUTER`; the history row and goal
fields must share the existing transaction; `LearnerTrackService` must be reachable from the new
module (exported from `ProgressionModule`, not the module barrel).

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: the proposed `POST /v1/goal-router/decisions` is **not** in
      `ROUTE_PATTERNS` and is documented only as proposed; existing
      `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`) exists; no goal-router route
      exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (16 modules — no
      `goal-router` folder yet) and `apps/frontend/src/features/` (15 features)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — track
      and history are Postgres via Prisma (`schema.prisma:279,305-314`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (not yet run — story is `planned`):

| Check                                                                                       | Result            |
| ------------------------------------------------------------------------------------------- | ----------------- |
| Unit tests: validation, recompute, syllabus rule, not-sure                                  | not run (planned) |
| DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`): history row + `source = "goal_router"` | not run (planned) |
| Same-value re-run → `changed: false`, no history row                                        | not run (planned) |
| Guest auth rejection                                                                        | not run (planned) |
| Module wiring test (`LearnerTrackService` reachable)                                        | not run (planned) |
