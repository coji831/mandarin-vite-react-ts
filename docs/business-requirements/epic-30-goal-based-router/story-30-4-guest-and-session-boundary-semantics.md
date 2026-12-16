---
purpose: "Story 30.4 — guest and session-boundary semantics: session-local guest choice with sign-in handoff, no guest server write, registered read path via GET /v1/progression/phase-gate; AC4 evidence"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 30.4: Guest and Session-Boundary Semantics

**Last Updated:** December 15, 2026

## Description

**As a** guest,
**I want** to complete the router and keep my choice on this device until I sign in,
**So that** I can start without an account and still persist my track later.

## Business Value

Guests have no persisted learner row: `PhaseGate` is keyed by `userId`, `createGuestPhaseGate()`
carries no `track`, and guests have no `LearnerTrackHistory` (measured 2026-12-15). AC4 — "the chosen
track survives a session boundary, and the choice appears in the switch history" — is inherently a
registered-learner property.

Owner decision Q5 was APPROVED on 2026-12-15 (option (a) — owner approved the recommended default):
guests may complete the three questions and view the preview (read-only), cannot write a server
learner record, and commit **session-locally** (e.g. `localStorage` key `pinyinpal.goalRouter.v1`),
labelled "saved on this device — sign in to save your track"; on sign-in/register a local guest
choice offers to persist through the router submit and is cleared after successful persistence. The
server is authoritative. The alternative (`GuestUpsell` sign-in gate before any local persistence)
was not chosen. Registered learners read the chosen track from the existing
`GET /v1/progression/phase-gate` via `usePhaseGate` — no second fetch. This story is **M1**,
unblocked for implementation (Q5 and Q8 approved 2026-12-15).

**Fix pass (2026-12-15, `b00fa4d5`):** the authenticated handoff is offered only while the current
draft still matches the device-local guest choice; edited answers commit as a normal registered
write. `pinyinpal.goalRouter.v1` is cleared after **any** successful server write (handoff or normal
registered commit). An authenticated return with a matching local choice lands directly on step 4.
`GuestUpsell` now forwards optional router `state` (registry description updated) and the
goal-router register CTA passes `{ from: "/learn/goal-router" }`. `normalizeSyllabusPreference`
narrows the shared-constants string to the closed `GoalSyllabusPreference` union.

## Acceptance Criteria

- [x] Guests can complete the three questions and view the preview (read-only) and commit
      session-locally; no server learner row, no `PhaseGate` write, no `LearnerTrackHistory` write is
      attempted for a guest. _Verify: RTL/integration test._ **2026-12-15:** verified —
      `goalRouterStorage.test.ts` + `goalRouterService.test.ts` (no POST, local key only) and the
      wizard RTL integration test (`GoalRouterWizard.integration.test.tsx`: guest commit → zero
      POSTs, local key written).
- [x] The guest choice survives a session boundary on the device (local storage key, e.g.
      `pinyinpal.goalRouter.v1`) and is labelled "saved on this device — sign in to save your track"
      (`GuestUpsell` or an inline prompt). _Verify: storage test + rendered copy._ **2026-12-15:**
      verified — `GOAL_ROUTER_STORAGE_KEY = "pinyinpal.goalRouter.v1"`; storage "survives a session
      boundary" test; `copy.test.ts` pins `GUEST_SAVED_LABEL` + `GuestUpsell` copy; wizard RTL test
      renders both.
- [x] On sign-in/register, a local guest choice offers to persist through the router submit; the
      server is authoritative; the local value is cleared after successful persistence. _Verify:
      integration test._ **2026-12-15:** verified — `persistGuestGoalChoice` clears the local key
      only after a successful `POST /v1/goal-router/decisions` (keeps it on failure); the
      authenticated handoff is offered only while the draft still matches the device-local choice
      (edited answers commit as a normal registered write); `pinyinpal.goalRouter.v1` is cleared
      after **any** successful server write; an authenticated return with a matching local choice
      lands directly on step 4; `GuestUpsell` forwards optional router `state` and the goal-router
      register CTA passes `{ from: "/learn/goal-router" }` (fix `b00fa4d5`). Verified by
      `goalRouterService.test.ts`, `useGoalRouter.test.tsx`, wizard RTL handoff/edit/return tests,
      `GuestUpsell.test.tsx` and `RegisterPage.test.tsx`.
- [x] Registered learners read the chosen track from `GET /v1/progression/phase-gate` via
      `usePhaseGate`; no second fetch is added. _Verify: hook/service test._ **2026-12-15:** verified
      — `usePhaseGate.test.tsx` asserts the goal-router fields are exposed with a single fetch;
      `phaseGateService.test.ts` preserves the goal fields through the one GET path.
- [x] AC4 evidence for registered learners: `track` survives a session boundary and the choice
      appears in `LearnerTrackHistory` with `source = "goal_router"`; guest evidence is local-only
      (Q5 approved 2026-12-15). _Verify: DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`) + RTL._
      **Verified against the Neon dev branch (2026-12-15):** guest RTL evidence verified;
      `apps/backend/tests/integration/goal-router.test.ts` ran with `RUN_DB_WRITE_TESTS=1` and passed
      4/4 — the committed track + goal fields persist on `PhaseGate` and the switch appears in
      `LearnerTrackHistory` with `source = "goal_router"` (first choice `previousTrack = null`, switch
      appends a second row); an app-level `ProgressionService.getOrCreatePhaseGate` read returns the
      full `PhaseGate` row including `track` and all five goal fields. Synthetic test rows cleaned up.

## Business Rules

1. **No invented guest row.** A guest has no `PhaseGate`, no `track` and no history; never create a
   guest learner record for the router.
2. **Session-local only for guests.** Guest persistence is device-local and cleared after a
   successful server persistence.
3. **One read path for registered learners.** `GET /v1/progression/phase-gate` / `usePhaseGate` is
   the authoritative read.
4. **Owner decision Q5 is approved (2026-12-15).** The guest design is option (a): session-local
   commit + sign-in handoff; the sign-in gate was not chosen.
5. **M1, unblocked for implementation (Q8 approved 2026-12-15).** No dependency on Epics 35/38;
   uses only the landed phase-gate read path.

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.3: Goal-Router Backend API** _(link to [`story-30-3-goal-router-backend-api.md`](story-30-3-goal-router-backend-api.md))_ (Predecessor — the registered write path)
- **Story 30.5: Goal-Router Wizard Surface** _(link to [`story-30-5-goal-router-wizard-surface.md`](story-30-5-goal-router-wizard-surface.md))_ (Consumer — the guest commit UI)
- **Implementation 30.4** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-4-guest-and-session-boundary-semantics.md`](../../issue-implementation/epic-30-goal-based-router/story-30-4-guest-and-session-boundary-semantics.md))_ (Mirrored implementation record)
- **Story 27.3: Learner Track and History** _(link to [`../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md`](../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md))_ (Dependency — `null` = not chosen; the record's semantics)
- **Epic 25: Secure Guest Identity & Route Gating** _(link to [`../epic-25-secure-guest-identity-and-route-gating/README.md`](../epic-25-secure-guest-identity-and-route-gating/README.md))_ (Related — guest identity model)

## Implementation Status

- **Status**: completed — guest storage, handoff service, types and copy landed 2026-12-15
  (`e4a73209`); handoff gating, auth return path and key-clear semantics fixed 2026-12-15
  (`b00fa4d5`); guest/handoff/read-path tests pass (targeted 8 files / 53 tests; frontend full suite
  169 files / 1274 tests passed); AC4's registered DB evidence verified against the Neon dev branch
  2026-12-15 (`goal-router.test.ts` 4/4 with `RUN_DB_WRITE_TESTS=1`; app-level phase-gate read)
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: e4a73209 — `feat(story-30-4): add goal-router guest storage and handoff semantics`
  (fix: `b00fa4d5` — `fix(story-30-4): gate handoff on draft and keep auth return path`)
