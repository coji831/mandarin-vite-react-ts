---
purpose: "Implementation spec for story 30.7 — post-gate flow wiring: router links to /learn/tone-gate when unpassed, gate pass CTA links to the router, status from GET /v1/tone-gate/status, no guard on the router — deferred, moved to Epic 29 (recorded 2026-12-15)"
status: deferred
last-verified: 2026-12-15
type: story
---

# Implementation 30-7: Post-Gate Flow Wiring

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-7-post-gate-flow-wiring.md`](../../business-requirements/epic-30-goal-based-router/story-30-7-post-gate-flow-wiring.md)
> **Last Updated:** December 15, 2026
> **Status:** deferred — moved to Epic 29 (recorded 2026-12-15) when Epic 30 closed its M1 scope;
> previously `planned` (M2; blocked on Story 29-6 and 29-3/29-5 → 34 → 31 → Q11). Q10 approved
> 2026-12-15 (option C1 — UX sequencing only, no router guard); M2 remained blocked (Q8). Carries
> the M2 `/learn/tone-gate` link + no-guard clause formerly bundled in Story 30.5 AC9 (re-slice
> 2026-12-15; AC1/AC3) — no AC ticked by Epic 30. Moved scope recorded in
> `## Incoming from Epic 30 (recorded 2026-12-15)` in `docs/planning/epics/epic-29.md` and
> cross-referenced in the Story 29.6 docs.

## Technical Scope

Wire the product-order navigation between the tone gate (Epic 29) and the goal router (Epic 30) as
UX sequencing only — no guard on the router. When Story 29-6 lands `/learn/tone-gate`, the router
surface links to it in the unpassed state, and the gate pass CTA links to `/learn/goal-router` when
`track` is null. Gate pass state is read from the existing `GET /v1/tone-gate/status` when needed.
No redirect loops; no automatic first-run redirect is added to login/register in M1.

**Ownership note (2026-12-15 re-slice):** the M2 `/learn/tone-gate` link and no-guard clause
formerly bundled into Story 30.5 AC9 is owned by this story — AC1 (router links to
`/learn/tone-gate` when unpassed; gate pass CTA links to `/learn/goal-router` when `track` is null)
and AC3 (the router is not guarded). Story 30.5 is `completed` 2026-12-15 with AC9 refined to its
verified M1-scope guarantee (no guard, no `/learn/tone-gate` link in M1); see the BR
[`story-30-5-goal-router-wizard-surface.md`](../../business-requirements/epic-30-goal-based-router/story-30-5-goal-router-wizard-surface.md).
**Deferred — moved to Epic 29 (recorded 2026-12-15):** owner-directed scope transfer so Epic 30 can
close on its M1 scope; no AC is ticked by Epic 30.

Measured 2026-12-15: `ROUTE_PATTERNS` has `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET),
`toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET) and `goalRouterDecisions:
"/v1/goal-router/decisions"` (`:38`, POST); `/learn/tone-gate` is owner-approved (Epic 29 design
gate, 2026-12-14) but Story 29-6 is `planned` and the route is not in
`apps/frontend/src/shared/constants/paths.ts` or `.github/page-inventory.json`;
`/learn/goal-router` now exists (`learn_goal_router`, `paths.ts:32`; `LearnRoutes.tsx:54`; page
inventory `conforms`); `RequireToneGateGuard` is mounted on no route today; 29-3/29-5 are blocked on
34 → 31 → Q11. M1 30-5 RTL test asserts the router renders for a guest even when
`toneGatePassed: true` and shows no tone-gate link.

**Files:**

- `apps/frontend/src/features/goal-router/components/GoalRouterCommitArea.tsx` (and the wizard) —
  update: `/learn/tone-gate` link/copy in the unpassed state (reserved slot; not rendered in M1)
- gate surface (Story 29-6, Epic 29) — update: pass CTA → `/learn/goal-router` when `track` is null
- gate status client read (existing `GET /v1/tone-gate/status` consumer) — update if needed
- navigation integration tests — **NEW**

## Implementation Details

### Sequencing rules (Q10 approved 2026-12-15 — option C1: UX sequencing only, no router guard)

- Product order: gate (Epic 29) → goal router (Epic 30) → loops (Epics 35/38).
- `RequireToneGateGuard` stays on track-specific study queues only (Epics 35/38); the router is not
  guarded and does not redirect on `toneGatePassed`.
- Unpassed router result/commit CTA links to `/learn/tone-gate`; gate pass CTA links to
  `/learn/goal-router` when `track` is null.
- If `GET /v1/tone-gate/status` reports passed, go to the post-commit destination (dashboard/learn).
- No redirect loops; login/register keep current behaviour (no automatic first-run redirect).

## Architecture Integration

```
/learn/tone-gate (Story 29-6, planned) ──pass CTA (track null)──► /learn/goal-router (30.5)
/learn/goal-router (30.5) ──unpassed link──► /learn/tone-gate
gate status read ──► GET /v1/tone-gate/status (ROUTE_PATTERNS:37, GET)
RequireToneGateGuard ──► Epics 35/38 study queues only (unchanged; NOT the router)
```

## Technical Challenges & Solutions

**None yet** — this is a planned story. Known constraint: the router must not be guarded (BM-3's lock
is narrow); the wiring waits for Story 29-6 and real pass state (29-3/29-5 → 34 → 31 → Q11).

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET) exists;
      `/learn/tone-gate` is a frontend route not yet in `paths.ts`; `/learn/goal-router` exists
      (`paths.ts:32`, `LearnRoutes.tsx:54`) and is unguarded (30-5)
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules
      including `tone-gate` and `goal-router`) and `apps/frontend/src/features/` (**16** features
      including `goal-router`)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — gate
      pass state is server state read via the status endpoint; no new data source claimed
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (M2 not run — story is `deferred`, moved to Epic 29 2026-12-15):

| Check                                                           | Result                                                                                                                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RTL navigation test: router → gate link; gate pass CTA → router | not run (blocked)                                                                                                                                            |
| Status read via `GET /v1/tone-gate/status`                      | not run (blocked)                                                                                                                                            |
| Router not guarded / no redirect on `toneGatePassed`            | pass in M1 — 30-5 RTL test renders the router for a guest with `toneGatePassed: true`; `LearnRoutes.goalRouter.test.tsx` covers guest + registered, no guard |
| No redirect loops; login/register behaviour unchanged           | not run (blocked)                                                                                                                                            |
