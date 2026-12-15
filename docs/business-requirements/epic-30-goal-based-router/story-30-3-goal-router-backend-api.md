---
purpose: "Story 30.3 — the goal-router backend API: validate and recompute the decision, write through LearnerTrackService.setTrack with source goal_router in one transaction, history row, same-value no-op"
status: planned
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
(`apps/backend/src/modules/progression/services/LearnerTrackService.ts:22-52`), but **no route reads or
writes `track` today** and no `goal-router` backend module exists (measured 2026-12-15: 16 modules,
none goal-router). This story adds the commit path: a proposed decision endpoint (recommended
`POST /v1/goal-router/decisions`, proposed and not in `ROUTE_PATTERNS`) that validates answers against
the shared
constants, recomputes `decideGoal`, and writes once.

Two traps make this non-trivial. First, `setTrack(userId, track, source = TRACK_SOURCES.MANUAL)`
defaults `source` to `"manual"` — the router **must** pass `TRACK_SOURCES.GOAL_ROUTER`
(`"goal_router"`), or every router write is misattributed in `LearnerTrackHistory`. Second,
`LearnerTrackRepository.setTrack` runs one `prisma.$transaction` (`LearnerTrackRepository.ts:43-44`)
that upserts `PhaseGate` and inserts the history row; the goal-profile payload must join that
transaction to stay atomic. The service is exported from `ProgressionModule`
(`nest/progression.module.ts:59`), not from the `progression` module barrel (`index.ts:20-21`) — a
micro-task makes it reachable from the new module. The owner decisions affecting this story are
APPROVED (2026-12-15): Q4 storage option A1, Q10 no router guard, Q11 field name `goalObjective`;
this story is **M1**, unblocked for implementation (Q8) and green on Epic 27's landed substrate.

## Acceptance Criteria

- [ ] A backend module (proposed `goal-router`; does not exist today) exposes the proposed decision
      endpoint (proposed `POST /v1/goal-router/decisions`, declared in `ROUTE_PATTERNS` when
      implemented) under
      `RequireAuthGuard`; the route key is declared in `ROUTE_PATTERNS`
      (`packages/shared-constants/src/index.js`) and documented in OpenAPI in the same change.
      _Verify: `ROUTE_PATTERNS` diff + controller test + OpenAPI._
- [ ] The service validates answers against the shared constants, recomputes `decideGoal` (never
      trusts a client-provided track), enforces the syllabus rule (certification only; default
      `"2025"`), and rejects unknown values with a structured validation error. _Verify: unit + HTTP
      tests._
- [ ] The write goes through
      `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` — the
      only track writer — in the single `prisma.$transaction` that upserts `PhaseGate` (track + goal
      fields) and inserts
      `LearnerTrackHistory`; the history row has `source = "goal_router"` and `previousTrack = null`
      for a first choice. _Verify: unit test + DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`)._
- [ ] A same-value re-run returns `{ changed: false }` and appends no history row; the goal fields
      still upsert. _Verify: test._
- [ ] "Not sure" writes `goalObjective = "not_sure"` with `track = "standard_hsk"`. _Verify: test._
- [ ] `LearnerTrackService` is reachable from the new module (add the barrel export or inject via
      `ProgressionModule`). _Verify: module wiring test._
- [ ] Guests get no write endpoint (auth rejection). _Verify: HTTP test._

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

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
