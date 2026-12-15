---
purpose: "Implementation spec for story 30.4 — guest and session-boundary semantics: session-local guest choice with sign-in handoff, no guest server write, registered read path via GET /v1/progression/phase-gate / usePhaseGate"
status: in-progress
last-verified: 2026-12-15
type: story
---

# Implementation 30-4: Guest and Session-Boundary Semantics

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-4-guest-and-session-boundary-semantics.md`](../../business-requirements/epic-30-goal-based-router/story-30-4-guest-and-session-boundary-semantics.md)
> **Last Updated:** December 15, 2026
> **Status:** in-progress — guest storage, handoff service, types and copy landed 2026-12-15
> (`e4a73209`); guest/handoff/read-path tests pass (frontend full suite 167 files / 1266 tests
> passed); AC5's registered DB evidence pending (opt-in integration test not executed — no
> authorized test DB; `.env.local` points at the shared Neon dev branch)

## Technical Scope

Guest and session-boundary semantics for the router: guests may complete the questions and view the
preview (read-only) and commit a session-local choice (`localStorage` key
`pinyinpal.goalRouter.v1`), labelled "saved on this device — sign in to save your track"; no server
learner row is created. On sign-in/register, a local guest choice offers to persist through the
router submit and is cleared after successful persistence (`persistGuestGoalChoice`). Registered
learners read the chosen track from the existing `GET /v1/progression/phase-gate` via `usePhaseGate`
— no second fetch.

Measured 2026-12-15 (after landing): `createGuestPhaseGate()` carries no `track`, guards have no
persisted row; `GET /v1/progression/phase-gate` (`progressionPhaseGate: "/v1/progression/phase-gate"`,
`ROUTE_PATTERNS:19`) returns the full `PhaseGate` row; frontend `usePhaseGate` / `phaseGateService`
fetch and cache it; `apps/frontend/src/features/` has **16** features including `goal-router`.

**Files:**

- `apps/frontend/src/features/goal-router/services/goalRouterStorage.ts` — **NEW**:
  `GOAL_ROUTER_STORAGE_KEY = "pinyinpal.goalRouter.v1"`, `buildGuestGoalChoice`,
  `readGuestGoalChoice`, `saveGuestGoalChoice`, `clearGuestGoalChoice`
- `apps/frontend/src/features/goal-router/services/goalRouterService.ts` — **NEW**:
  `buildGoalDecisionRequest`, `submitGoalDecision` (`POST ROUTE_PATTERNS.goalRouterDecisions`),
  `persistGuestGoalChoice` (clears the local key only after a successful POST)
- `apps/frontend/src/features/goal-router/types/index.ts` — **NEW**: `GuestGoalChoice`,
  `GoalRouterStep`, `GoalAnswersDraft`, `GoalRouterCommitErrorTarget`, `GoalRouterOutcome`
- `apps/frontend/src/features/goal-router/constants/copy.ts` — **NEW**: pinned guest labels/copy
  (`GUEST_SAVED_LABEL`, `GUEST_UPSELL_*`, `HANDOFF_CTA`, `handoffPrompt`, error/retry copy)
- `apps/frontend/src/features/goal-router/index.ts` — **NEW**: feature barrel
- `apps/frontend/src/features/goal-router/services/__tests__/goalRouterStorage.test.ts` — **NEW**
- `apps/frontend/src/features/goal-router/services/__tests__/goalRouterService.test.ts` — **NEW**
- `apps/frontend/src/features/goal-router/constants/__tests__/copy.test.ts` — **NEW**
- `apps/frontend/src/shared/hooks/__tests__/usePhaseGate.test.tsx` — update: goal-field single-fetch
  coverage
- `apps/frontend/src/shared/services/__tests__/phaseGateService.test.ts` — update: goal fields
  preserved through the one GET path and cache
- `apps/frontend/src/shared/services/phaseGateService.ts` / `shared/hooks/usePhaseGate.ts` — no
  change needed (the existing read returns the extended `PhaseGate` row)

## Implementation Details

### Behaviour (Q5 approved 2026-12-15 — option (a), session-local + sign-in handoff)

- Guest flow: three questions → preview (read-only) → commit writes the local storage key only; a
  `GuestUpsell`/inline prompt offers sign-in; no POST, no `PhaseGate` write, no `LearnerTrackHistory`
  row.
- Label: "Saved on this device — sign in to save your track" (`GUEST_SAVED_LABEL`).
- Sign-in/register handoff: if a local choice exists, `persistGuestGoalChoice` persists it through
  `submitGoalDecision`; the server response is authoritative; the local key is cleared only after a
  successful response and kept on failure for retry.
- Registered read: `usePhaseGate` → `GET /v1/progression/phase-gate` → `track` (optional, nullable
  in the shared type) plus the goal-router fields; a single fetch.
- AC4 evidence: registered learners only (DB integration test — pending, not executed); guest
  evidence is the local persistence test.

## Architecture Integration

```
Guest:      GoalRouter wizard ──► localStorage `pinyinpal.goalRouter.v1` (device) ──► GuestUpsell / sign-in
Handoff:    persistGuestGoalChoice ──► POST /v1/goal-router/decisions ──► clear local key after success
Registered: GoalRouter wizard ──► POST /v1/goal-router/decisions (ROUTE_PATTERNS.goalRouterDecisions)
                                    ──► PhaseGate.track + goal fields + LearnerTrackHistory
Read:       usePhaseGate ──► GET /v1/progression/phase-gate (ROUTE_PATTERNS:19) ──► track + goal fields (nullable)
```

## Technical Challenges & Solutions

**Problem:** a guest has no learner row, so a local write failure (private mode/quota) or a corrupt
stored value must not crash the wizard. **Solution:** `readGuestGoalChoice` degrades to `null` on
absent/corrupt/unavailable storage; `saveGuestGoalChoice` lets a storage failure throw so the UI can
show `Failed to save your track` + retry; `clearGuestGoalChoice` swallows an unavailable-storage
clear (nothing to clear).

**Problem:** the sign-in handoff must not lose a guest's choice if the server submit fails, and must
not leave the device key behind after success. **Solution:** `persistGuestGoalChoice` awaits
`submitGoalDecision` first and calls `clearGuestGoalChoice()` only after the promise resolves; a
failed POST keeps the local key intact for retry (verified by `goalRouterService.test.ts` and the
wizard RTL handoff test).

**Problem:** the registered read must not add a second fetch while the `PhaseGate` row now carries
goal fields. **Solution:** the existing `GET /v1/progression/phase-gate` / `usePhaseGate` path is
reused; tests assert the goal fields survive the single fetch and cache
(`usePhaseGate.test.tsx`, `phaseGateService.test.ts`).

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: uses the existing
      `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`) and
      `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, POST) for the handoff/registered
      submit
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules) and
      `apps/frontend/src/features/` (**16** features — `goal-router` now exists)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      registered read is Postgres-backed via the phase-gate API and registered writes go to
      `POST /v1/goal-router/decisions`; guest choice is browser `localStorage` only (no guest row)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Verification (2026-12-15):

| Check                                                               | Result                                                                                                                                   |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend full suite (`npm test --workspace=@mandarin/frontend`)     | 167 files / 1266 tests passed (engineer gate, 2026-12-15)                                                                                |
| Guest commit writes local storage only; no API POST, no history row | pass — `goalRouterStorage.test.ts` + `goalRouterService.test.ts`; wizard RTL integration test (guest commit → 0 POSTs, key written)      |
| Session-boundary persistence of the guest choice + label copy       | pass — storage "survives a session boundary" test; `copy.test.ts` pins `GUEST_SAVED_LABEL` + `GuestUpsell` copy; wizard RTL renders both |
| Sign-in handoff persists and clears local value                     | pass — `persistGuestGoalChoice` clears after success and keeps on failure; `goalRouterService.test.ts` + wizard RTL handoff retry test   |
| Registered read via `usePhaseGate` / phase-gate API (single fetch)  | pass — `usePhaseGate.test.tsx` + `phaseGateService.test.ts` goal-field coverage                                                          |
| AC4 DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`)             | **not executed** — no authorized test DB; `.env.local` points at the shared Neon dev branch; pending                                     |

## Implementation Status

- **Status**: in-progress — implementation landed 2026-12-15; guest storage, handoff, copy and read
  path tests pass; AC5's registered-learner DB evidence is pending (opt-in integration test not
  executed — no authorized test DB).
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: e4a73209 — `feat(story-30-4): add goal-router guest storage and handoff semantics`

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
