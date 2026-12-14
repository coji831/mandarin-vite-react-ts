---
purpose: "Story 29.4 — RequireToneGateGuard, the TONE_GATE_REQUIRED error contract, a guest signed gate token, and the narrow-lock contract for Epics 35/38"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 29.4: `RequireToneGateGuard`, Error Contract and Guest Gate Token

**Last Updated:** December 14, 2026

## Description

**As the** system,
**I want** a server-side guard that enforces the tone-gate pass only on track-specific study queues and
a server-signed gate token for guests,
**So that** the narrow lock holds without a client flag and without blocking browsing.

## Business Value

BM-3 permits **one** prerequisite: "the shared Pinyin and tone-pair module must be completed before
track-specific study queues open. It is not a content wall and not a paid wall — every visitor, guest
included, may pass it". The epic's lock is narrow: unpassed learners may browse, read, practise freeform
and retry the gate; only track-specific study queues are closed.

Today there is **no route to lock**: the frontend route constants
(`apps/frontend/src/shared/constants/paths.ts`) list `learn/*` and `practices/*` only — no `/study`
constant — and `ROUTE_PATTERNS` has no study endpoint; Epics 35 and 38 build the queues. Existing
backend guards are auth-only (`AuthGuard`, `OptionalAuthGuard`, `RequireAuthGuard`, with shared helpers
in `auth-guard.shared.ts`); no phase-gate, track or tone-gate guard exists.

Enforcement is two-part: registered learners are checked against `toneGatePassed` on `PhaseGate`;
guests have no persisted learner row (a guest request carries no verifiable access token, so
`req.userId` is undefined) and therefore need a server-signed, HttpOnly gate token validated by the
guard — never a client boolean. Token TTL/persistence is an open owner decision (TBD); the 35/38
guard-adoption contract is recorded in both epics' `Incoming from Epic 29` sections (2026-12-14).

## Acceptance Criteria

- [ ] A server-side `RequireToneGateGuard` denies a learner without a pass using the stable
      `TONE_GATE_REQUIRED` error contract — registered learners read `toneGatePassed` on `PhaseGate`;
      guests need a valid signed gate token. _Verify: controller/service unit tests on both branches._
- [ ] The guard is applied to track-specific study-queue routes **only**; browsing, reading, freeform
      practice and gate retry stay open — asserted by a route-matrix test on both halves. _Verify: the
      queue half closes when a study-queue route exists (Epics 35/38); the open half is testable now
      once the guard exists._
- [ ] Guests receive a server-signed, HttpOnly gate token on pass; the guard validates signature and
      TTL; no client-supplied boolean is accepted. _Verify: token issue/verify tests; tampered/expired
      token rejected; TTL/persistence is an owner decision (TBD)._
- [ ] The contract for Epics 35 and 38 to apply the guard to their queues is documented and linked;
      no queue route is invented in this story. _Verify: contract note + links in the implementation
      doc; `ROUTE_PATTERNS` unchanged unless a gate route is added and declared there._
- [ ] The error payload does not leak the learner's score; the retry-with-guidance path stays open to
      an unpassed learner. _Verify: payload assertion._
- [ ] No client flag, cookie, or header can grant the pass. _Verify: guard tests._

## Business Rules

1. **Narrow lock:** only track-specific study queues are gated; everything else stays open.
2. **Server-side enforcement only** (BM-3); never a client flag.
3. **Guests may pass** and are never blocked by payment; a guest pass is server-verifiable through the
   signed token.
4. **Epic 29 ships the guard and contract; Epics 35/38 apply it** — the adoption contract is recorded
   in each epic's `Incoming from Epic 29` section (2026-12-14).
5. **AC1's queue half is cross-epic:** it closes when a queue route exists; the carry-forward is
   recorded in `epic-35.md` and `epic-38.md` under `Incoming from Epic 29` (2026-12-14).

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.2: `toneGatePassed` Field and `GATE_THRESHOLDS`** _(link to [`story-29-2-tone-gate-field-and-thresholds.md`](story-29-2-tone-gate-field-and-thresholds.md))_ (Predecessor — the field)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Predecessor — sets the pass)
- **Story 29.5: Guest Attempt Budget — 3 Scored Attempts, 4th → Self-Check Fallback** _(link to [`story-29-5-guest-attempt-budget.md`](story-29-5-guest-attempt-budget.md))_ (Sibling — guest path)
- **Epic 35: Standard HSK Loop** _(link to [`../../planning/epics/epic-35.md`](../../planning/epics/epic-35.md))_ (Consumer — applies the guard to its queue)
- **Epic 38: Fast Casual Loop** _(link to [`../../planning/epics/epic-38.md`](../../planning/epics/epic-38.md))_ (Consumer — applies the guard to its queue)
- **Epic 30: Goal-Based Router** _(link to [`../../planning/epics/epic-30.md`](../../planning/epics/epic-30.md))_ (Dependent — the router runs after the gate)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
