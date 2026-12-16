---
purpose: "Story 30.7 — post-gate flow wiring: router links to /learn/tone-gate when unpassed, gate pass CTA links to the router, status read from GET /v1/tone-gate/status, no guard on the router — deferred, moved to Epic 29 (recorded 2026-12-15)"
status: deferred
last-verified: 2026-12-15
type: story
---

# Story 30.7: Post-Gate Flow Wiring

**Last Updated:** December 15, 2026

## Description

**As a** learner,
**I want** the gate and the router to link to each other in product order (gate → router → loops),
**So that** I know where I am without the router being locked by the gate.

## Business Value

The epic's "needs 29 (the router runs after the gate)" is **product sequencing, not
authorization**. BM-3's lock is narrow — only track-specific study queues are gated
(`docs/business/business-model.md:147`) — and BM-3 permits browsing; guarding the router would widen
that lock and couple Epic 30 to the blocked 34 → 31 → Q11 chain. Owner decision Q10 was APPROVED on
2026-12-15 (option C1 — owner approved the recommended default): UX sequencing only — no guard on
`/learn/goal-router`; `RequireToneGateGuard` stays on Epics 35/38 study queues.

The wiring itself is blocked: Epic 29 owns the gate surface at `/learn/tone-gate` (owner-approved
2026-12-14), but Story 29-6 is `planned`, the route is not in
`apps/frontend/src/shared/constants/paths.ts` or `.github/page-inventory.json`, and 29-3/29-5 (real
pass state) are blocked on 34 → 31 → Q11. The gate's status read exists:
`toneGateStatus: "/v1/tone-gate/status"` (`packages/shared-constants/src/index.js:37`, GET). M1
(30-1…30-5) landed 2026-12-15: `/learn/goal-router` exists (`paths.ts:32`, `LearnRoutes.tsx:54`)
with no guard and no `/learn/tone-gate` link. This story is **M2, blocked on Story 29-6** (and real
pass state from 29-3/29-5).

**Ownership note (2026-12-15 re-slice).** The M2 `/learn/tone-gate` link and no-guard clause formerly
bundled into Story 30.5 AC9 is owned by this story: AC1 ("when Story 29-6 lands `/learn/tone-gate`,
the router surface links to it when the gate is unpassed; the gate pass CTA links to
`/learn/goal-router` when `track` is null") and AC3 ("the router is not guarded and does not
redirect on `toneGatePassed`"). Story 30.5 was marked `completed` 2026-12-15 with AC9 refined to
its verified M1-scope guarantee (no router guard, no `/learn/tone-gate` link rendered in M1), and
cross-links here; see
[Story 30.5](story-30-5-goal-router-wizard-surface.md).

**Deferred — moved to Epic 29 (recorded 2026-12-15).** Owner-directed scope transfer so Epic 30 can
close on its M1 scope: post-gate flow wiring is owned by **Epic 29** (the gate surface's owner). The
moved scope and its AC summary are recorded in `## Incoming from Epic 30 (recorded 2026-12-15)` in
`docs/planning/epics/epic-29.md` and cross-referenced in the Story 29.6 BR and implementation docs.
Status is `deferred`; the ACs below stay unticked and are not owned by Epic 30.

## Acceptance Criteria

> **Deferred — moved to Epic 29 (recorded 2026-12-15).** All ACs below are unticked; see Epic 29's
> incoming section for the moved scope and AC summary.

- [ ] When Story 29-6 lands `/learn/tone-gate`, the router surface links to it when the gate is
      unpassed; the gate pass CTA links to `/learn/goal-router` when `track` is null. _Verify: RTL
      navigation test._
- [ ] Gate pass state is read from `GET /v1/tone-gate/status`
      (`toneGateStatus: "/v1/tone-gate/status"`, `ROUTE_PATTERNS:37`) when needed; no new route is
      invented. _Verify: service/hook test._
- [ ] The router is not guarded and does not redirect on `toneGatePassed`;
      `RequireToneGateGuard` remains on Epics 35/38 study queues only (Q10 approved 2026-12-15).
      _Verify: route-matrix test / code review._
- [ ] No redirect loops; no automatic first-run redirect is added to login/register in M1 (current
      behaviour kept). _Verify: router tests._
- [ ] Dependency truth recorded: blocked on Story 29-6 (`/learn/tone-gate`, planned) and real pass
      state from 29-3/29-5, themselves blocked on 34 → 31 → Q11. _Verify: story status + design
      spec._

## Business Rules

1. **Sequencing, not authorization.** The router is never guarded; BM-3's narrow lock is not widened.
2. **Ownership boundary.** Epic 29 owns `/learn/tone-gate`; Epic 30 owns `/learn/goal-router` and
   links to the gate.
3. **No invented routes.** Only routes that exist (or are approved and declared in `paths.ts`) are
   linked.
4. **No redirect loops / no forced first-run redirect** in M1.
5. **M2 remains blocked (Q8 approved 2026-12-15; Q10 approved 2026-12-15 — UX sequencing only):**
   blocked on Story 29-6 and real pass state (29-3/29-5 → 34 → 31 → Q11); M1 (30-1…30-5) landed
   2026-12-15 with the router unguarded and no gate link.

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.5: Goal-Router Wizard Surface** _(link to [`story-30-5-goal-router-wizard-surface.md`](story-30-5-goal-router-wizard-surface.md))_ (Predecessor — the surface being wired; its former AC9 M2 gate-link/no-guard clause is owned here, re-slice 2026-12-15)
- **Implementation 30.7** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-7-post-gate-flow-wiring.md`](../../issue-implementation/epic-30-goal-based-router/story-30-7-post-gate-flow-wiring.md))_ (Mirrored implementation record)
- **Story 29.6: Gate Wizard Surface** _(link to [`../epic-29-shared-pinyin-tone-gate/story-29-6-wizard-surface.md`](../epic-29-shared-pinyin-tone-gate/story-29-6-wizard-surface.md))_ (Dependency — `/learn/tone-gate`)
- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`../epic-29-shared-pinyin-tone-gate/README.md`](../epic-29-shared-pinyin-tone-gate/README.md))_ (Dependency — gate substrate and status endpoint)
- **Epic 35: Standard HSK Loop** _(link to [`../../planning/epics/epic-35.md`](../../planning/epics/epic-35.md))_ (Related — guard stays on study queues)
- **Epic 38: Fast Casual Loop** _(link to [`../../planning/epics/epic-38.md`](../../planning/epics/epic-38.md))_ (Related — guard stays on study queues)

## Implementation Status

- **Status**: deferred — moved to Epic 29 (recorded 2026-12-15) when Epic 30 closed its M1 scope.
  Before the move the story was `planned` (M2; blocked on Story 29-6 and 29-3/29-5 → 34 → 31 →
  Q11). M1 landed 2026-12-15 (30-5 `completed` after the 2026-12-15 re-slice): `/learn/goal-router`
  renders unguarded for guest and registered visitors, and no `/learn/tone-gate` link exists. The
  former 30-5 AC9 M2 gate-link + no-guard clause is carried with this story (AC1/AC3) — not ticked
  by Epic 30.
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: no commit on this branch
