---
purpose: "Implementation spec for story 30.4 — guest and session-boundary semantics: session-local guest choice with sign-in handoff, no guest server write, registered read path via GET /v1/progression/phase-gate / usePhaseGate"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 30-4: Guest and Session-Boundary Semantics

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-4-guest-and-session-boundary-semantics.md`](../../business-requirements/epic-30-goal-based-router/story-30-4-guest-and-session-boundary-semantics.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — M1; unblocked for implementation (owner decision Q5 approved 2026-12-15 —
> option (a); Q8 approved 2026-12-15)

## Technical Scope

Guest and session-boundary semantics for the router: guests may complete the questions and view the
preview (read-only) and commit a session-local choice (e.g. `localStorage` key
`pinyinpal.goalRouter.v1`), labelled "saved on this device — sign in to save your track"; no server
learner row is created. On sign-in/register, a local guest choice offers to persist through the
router submit and is cleared after successful persistence. Registered learners read the chosen track
from the existing `GET /v1/progression/phase-gate` via `usePhaseGate` — no second fetch.

Measured 2026-12-15: `createGuestPhaseGate()` carries no `track`, guards have no persisted row;
`GET /v1/progression/phase-gate` (`progressionPhaseGate: "/v1/progression/phase-gate"`,
`ROUTE_PATTERNS:19`) returns the full `PhaseGate` row; frontend `usePhaseGate` /
`phaseGateService` already fetch and cache it; `apps/frontend/src/features/` has no goal-router
feature.

**Files:**

- goal-router frontend feature client/store (guest local storage adapter + sign-in handoff) —
  **NEW** (folder and component names fixed at implementation)
- `apps/frontend/src/shared/services/phaseGateService.ts` / `shared/hooks/usePhaseGate.ts` — no
  change expected (registered read already returns `track`); update only if typed fields are needed
- RTL/integration tests for guest commit, storage persistence, handoff and registered read — **NEW**

## Implementation Details

### Behaviour (Q5 approved 2026-12-15 — option (a), session-local + sign-in handoff)

- Guest flow: three questions → preview (read-only) → commit writes the local storage key only; a
  `GuestUpsell`/inline prompt offers sign-in; no POST, no `PhaseGate` write, no `LearnerTrackHistory`
  row.
- Label: "saved on this device — sign in to save your track".
- Sign-in/register handoff: if a local choice exists, offer to persist it through the router submit;
  server response is authoritative; clear the local value on success.
- Registered read: `usePhaseGate` → `GET /v1/progression/phase-gate` → `track` (optional, nullable
  in the shared type).
- AC4 evidence: registered learners only (DB integration test); guest evidence is the local
  persistence test.

## Architecture Integration

```
Guest:  GoalRouter wizard ──► local storage (session-local, device) ──► GuestUpsell / sign-in
Registered: GoalRouter wizard ──► proposed decision endpoint (30.3) ──► PhaseGate.track + history
Read:   usePhaseGate ──► GET /v1/progression/phase-gate (ROUTE_PATTERNS:19) ──► track (nullable)
```

## Technical Challenges & Solutions

**None yet** — this is a planned story. Known constraint: guests have no learner row, so AC4's
"appears in the switch history" is asserted for registered learners; guest evidence is session-local
only.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: uses the existing
      `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`); the decision endpoint is
      proposed (30.3) and not in `ROUTE_PATTERNS`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (16 modules) and
      `apps/frontend/src/features/` (15 features — no goal-router feature yet)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      registered read is Postgres-backed via the phase-gate API; guest choice is browser local
      storage only (no guest row)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (not yet run — story is `planned`):

| Check                                                               | Result            |
| ------------------------------------------------------------------- | ----------------- |
| Guest commit writes local storage only; no API POST, no history row | not run (planned) |
| Session-boundary persistence of the guest choice + label copy       | not run (planned) |
| Sign-in handoff persists and clears local value                     | not run (planned) |
| Registered read via `usePhaseGate` / phase-gate API                 | not run (planned) |
| AC4 DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`)             | not run (planned) |
