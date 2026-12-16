---
purpose: "Implementation spec for story 30.4 — guest and session-boundary semantics: session-local guest choice with sign-in handoff, no guest server write, registered read path via GET /v1/progression/phase-gate / usePhaseGate"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 30-4: Guest and Session-Boundary Semantics

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-4-guest-and-session-boundary-semantics.md`](../../business-requirements/epic-30-goal-based-router/story-30-4-guest-and-session-boundary-semantics.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — guest storage, handoff service, types and copy landed 2026-12-15
> (`e4a73209`); handoff gating, auth return path and key-clear semantics fixed 2026-12-15
> (`b00fa4d5`); targeted 8 files / 53 tests and frontend full suite 169 files / 1274 tests passed;
> AC4's registered DB evidence verified against the Neon dev branch 2026-12-15 (`goal-router.test.ts`
> 4/4 with `RUN_DB_WRITE_TESTS=1`; migration applied; app-level phase-gate read)

## Technical Scope

Guest and session-boundary semantics for the router: guests may complete the questions and view the
preview (read-only) and commit a session-local choice (`localStorage` key
`pinyinpal.goalRouter.v1`), labelled "saved on this device — sign in to save your track"; no server
learner row is created. On sign-in/register, a local guest choice offers to persist through the
router submit and the local key is cleared after **any** successful server write. Handoff semantics
(fix `b00fa4d5`): the authenticated handoff is offered only while the current draft still matches
the device-local guest choice; edited answers commit as a normal registered write; an authenticated
return with a matching local choice lands directly on step 4; `GuestUpsell` forwards optional router
`state` and the goal-router register CTA passes `{ from: "/learn/goal-router" }`. Registered learners
read the chosen track from the existing `GET /v1/progression/phase-gate` via `usePhaseGate` — no
second fetch. `normalizeSyllabusPreference` narrows the shared-constants string to the closed
`GoalSyllabusPreference` union.

Measured 2026-12-15 (after landing): `createGuestPhaseGate()` carries no `track`, guards have no
persisted row; `GET /v1/progression/phase-gate` (`progressionPhaseGate: "/v1/progression/phase-gate"`,
`ROUTE_PATTERNS:19`) returns the full `PhaseGate` row; frontend `usePhaseGate` / `phaseGateService`
fetch and cache it; `apps/frontend/src/features/` has **16** features including `goal-router`.

**Files:**

- `apps/frontend/src/features/goal-router/services/goalRouterStorage.ts` — **NEW**:
  `GOAL_ROUTER_STORAGE_KEY = "pinyinpal.goalRouter.v1"`, `buildGuestGoalChoice`,
  `readGuestGoalChoice`, `saveGuestGoalChoice`, `clearGuestGoalChoice`; fix `b00fa4d5` adds
  `normalizeSyllabusPreference` (narrows the shared-constants string to `GoalSyllabusPreference`)
- `apps/frontend/src/features/goal-router/services/goalRouterService.ts` — **NEW**:
  `buildGoalDecisionRequest`, `submitGoalDecision` (`POST ROUTE_PATTERNS.goalRouterDecisions`),
  `persistGuestGoalChoice` (clears the local key only after a successful POST)
- `apps/frontend/src/features/goal-router/types/index.ts` — **NEW**: `GuestGoalChoice`,
  `GoalRouterStep`, `GoalAnswersDraft`, `GoalRouterCommitErrorTarget`, `GoalRouterOutcome`
- `apps/frontend/src/features/goal-router/constants/copy.ts` — **NEW**: pinned guest labels/copy
  (`GUEST_SAVED_LABEL`, `GUEST_UPSELL_*`, `HANDOFF_CTA`, `handoffPrompt`, error/retry copy)
- `apps/frontend/src/features/goal-router/hooks/useGoalRouter.ts` — update (fix `b00fa4d5`):
  handoff offered only while the draft matches the device-local choice; edited draft commits as a
  normal registered write; `pinyinpal.goalRouter.v1` cleared after any successful server write;
  authenticated return with a matching local choice lands directly on step 4
- `apps/frontend/src/features/goal-router/components/GoalRouterCommitArea.tsx` — update (fix
  `b00fa4d5`): `handoffChoice` prop replaces `isAuthenticated`/`localChoice`; `GuestUpsell` receives
  `state={{ from: learn_goal_router }}`; `GoalRouterWizard.tsx` passes `handoffChoice` through
- `apps/frontend/src/shared/components/GuestUpsell/GuestUpsell.tsx` — update (fix `b00fa4d5`):
  optional router `state` forwarded to `navigate(to, { state })`; `.github/component-registry.json`
  description updated
- `apps/frontend/src/features/goal-router/index.ts` — **NEW**: feature barrel (trimmed to the
  consumer-facing surface in fix `f5582d20`)
- `apps/frontend/src/features/goal-router/services/__tests__/goalRouterStorage.test.ts` — **NEW**
- `apps/frontend/src/features/goal-router/services/__tests__/goalRouterService.test.ts` — **NEW**
- `apps/frontend/src/features/goal-router/constants/__tests__/copy.test.ts` — **NEW**
- `apps/frontend/src/features/goal-router/hooks/__tests__/useGoalRouter.test.tsx` — **NEW** (fix
  `f5582d20`): edited-draft commit + key clear, handoff retry target
- `apps/frontend/src/features/goal-router/components/__tests__/GoalRouterWizard.integration.test.tsx`
  — update (fixes `b00fa4d5`, `f5582d20`): register return path, immediate handoff, edited-draft
  commit
- `apps/frontend/src/shared/components/GuestUpsell/__tests__/GuestUpsell.test.tsx` — update: router
  `state` forwarding
- `apps/frontend/src/pages/__tests__/RegisterPage.test.tsx` — update: return to
  `/learn/goal-router` when `from` is set
- `apps/frontend/src/shared/hooks/__tests__/usePhaseGate.test.tsx` — update: goal-field single-fetch
  coverage
- `apps/frontend/src/shared/services/__tests__/phaseGateService.test.ts` — update: goal fields
  preserved through the one GET path and cache
- `apps/frontend/src/shared/services/phaseGateService.ts` / `shared/hooks/usePhaseGate.ts` — no
  change needed (the existing read returns the extended `PhaseGate` row)
- `apps/frontend/src/features/goal-router/docs/design.md` — **does not exist** (verified 2026-12-15:
  the feature has no `docs/` folder; the design record lives in the Epic 30 design spec)

## Implementation Details

### Behaviour (Q5 approved 2026-12-15 — option (a), session-local + sign-in handoff)

- Guest flow: three questions → preview (read-only) → commit writes the local storage key only; a
  `GuestUpsell`/inline prompt offers sign-in; no POST, no `PhaseGate` write, no `LearnerTrackHistory`
  row.
- Label: "Saved on this device — sign in to save your track" (`GUEST_SAVED_LABEL`).
- Sign-in/register handoff: if a local choice exists and the draft still matches it, the handoff is
  offered (immediately on step 4 when an authenticated visitor returns with a matching local
  choice); `persistGuestGoalChoice` persists it through `submitGoalDecision`; the server response is
  authoritative; the local key is cleared only after a successful response and kept on failure for
  retry. If the learner edits any answer, the handoff is suppressed, the edited draft commits as a
  normal registered write, and `pinyinpal.goalRouter.v1` is cleared after that successful write
  too. The guest `GuestUpsell` register CTA forwards `{ from: "/learn/goal-router" }` so register
  returns to the router.
- Registered read: `usePhaseGate` → `GET /v1/progression/phase-gate` → `track` (optional, nullable
  in the shared type) plus the goal-router fields; a single fetch.
- AC4 evidence: registered learners (DB integration test passed 4/4 against the Neon dev branch
  2026-12-15 — the committed track + goal fields persist on `PhaseGate` and the switch appears in
  `LearnerTrackHistory` with `source = "goal_router"`; the app-level `ProgressionService` read
  returns the full row); guest evidence is the local persistence test.

## Architecture Integration

```
Guest:      GoalRouter wizard ──► localStorage `pinyinpal.goalRouter.v1` (device) ──► GuestUpsell / sign-in
Handoff:    persistGuestGoalChoice ──► POST /v1/goal-router/decisions ──► clear local key after ANY successful server write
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

**Problem (fix `b00fa4d5`):** an authenticated learner who edited answers after sign-in still saw
the stale device-local handoff, a normal registered commit did not clear `pinyinpal.goalRouter.v1`,
an authenticated return with a matching local choice forced re-answering steps 1–3, and register
lost the return path. **Solution:** `handoffChoice` is computed only when `isAuthenticated`, the
local choice exists and `draftMatchesChoice(draft, localChoice)`; any successful server write calls
`clearGuestGoalChoice()`; the hook initialises on step 4 (or moves there once auth resolves) when
an authenticated visitor returns with a matching local choice; `GuestUpsell` accepts an optional
`state` forwarded to `navigate`, and `GoalRouterCommitArea` passes
`state={{ from: learn_goal_router }}`. `useGoalRouter.test.tsx`, the wizard integration tests,
`GuestUpsell.test.tsx` and `RegisterPage.test.tsx` cover each branch.

**Problem:** the shared matrix returns a loose `string | null` syllabus while the shared type uses
the closed `GoalSyllabusPreference` union. **Solution:** `normalizeSyllabusPreference` in
`goalRouterStorage.ts` narrows the value to `"2025" | null`, keeping the storage/hook types aligned
with the closed union.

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

| Check                                                                                               | Result                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend targeted tests (8 files)                                                                   | 8 files / 53 tests passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                                  |
| Frontend full suite (`npm test --workspace=@mandarin/frontend`)                                     | 169 files / 1274 tests passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                              |
| Guest commit writes local storage only; no API POST, no history row                                 | pass — `goalRouterStorage.test.ts` + `goalRouterService.test.ts`; wizard RTL integration test (guest commit → 0 POSTs, key written)                                                                                                                                                                                              |
| Session-boundary persistence of the guest choice + label copy                                       | pass — storage "survives a session boundary" test; `copy.test.ts` pins `GUEST_SAVED_LABEL` + `GuestUpsell` copy; wizard RTL renders both                                                                                                                                                                                         |
| Sign-in handoff persists and clears local value                                                     | pass — `persistGuestGoalChoice` clears after success and keeps on failure; `goalRouterService.test.ts` + wizard RTL handoff retry test; `useGoalRouter.test.tsx` covers the retry target                                                                                                                                         |
| Handoff gated on draft match; edited draft commits normally; key cleared after any successful write | pass — `useGoalRouter.test.tsx` (edited draft POSTed, local key cleared) + wizard integration test; `handoffChoice` is `null` after an edit                                                                                                                                                                                      |
| Authenticated return with matching local choice lands on step 4                                     | pass — `useGoalRouter.test.tsx` (`step === 4`, handoff choice present) + wizard RTL immediate-handoff test                                                                                                                                                                                                                       |
| GuestUpsell forwards router state; register returns to goal router                                  | pass — `GuestUpsell.test.tsx` (state forwarding) + `RegisterPage.test.tsx` (`from: /learn/goal-router`); wizard RTL register return path                                                                                                                                                                                         |
| Registered read via `usePhaseGate` / phase-gate API (single fetch)                                  | pass — `usePhaseGate.test.tsx` + `phaseGateService.test.ts` goal-field coverage                                                                                                                                                                                                                                                  |
| AC4 DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`)                                             | **passed 4/4** on the Neon dev branch 2026-12-15 — `goal-router.test.ts` proves the committed track + goal fields persist on `PhaseGate` and the choice appears in `LearnerTrackHistory` with `source = "goal_router"`; app-level `ProgressionService.getOrCreatePhaseGate` read returns the full row; synthetic rows cleaned up |

## Implementation Status

- **Status**: completed — implementation landed 2026-12-15 (`e4a73209`); handoff gating, auth
  return path and key-clear semantics fixed 2026-12-15 (`b00fa4d5`); guest storage, handoff, copy
  and read path tests pass (targeted 8 files / 53 tests; full suite 169 files / 1274 tests); AC4's
  registered-learner DB evidence verified against the Neon dev branch 2026-12-15 (`goal-router.test.ts`
  4/4 with `RUN_DB_WRITE_TESTS=1`; migration applied; app-level phase-gate read).
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: e4a73209 — `feat(story-30-4): add goal-router guest storage and handoff semantics`
  (fix: `b00fa4d5` — `fix(story-30-4): gate handoff on draft and keep auth return path`)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
