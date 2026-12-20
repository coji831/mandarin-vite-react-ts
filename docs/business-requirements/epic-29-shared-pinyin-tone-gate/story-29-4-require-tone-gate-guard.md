---
purpose: "Story 29.4 — RequireToneGateGuard, the TONE_GATE_REQUIRED error contract, a guest signed gate token, and the narrow-lock contract for Epics 35/38"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 29.4: `RequireToneGateGuard`, Error Contract and Guest Gate Token

**Last Updated:** December 15, 2026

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
guard — never a client boolean. **Owner decisions (2026-12-14):** HttpOnly cookie `toneGateToken`;
signed claims `{ scope: "tone_gate", env }`; TTL 24 h (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`);
SameSite=Lax, Secure outside dev; `ROUTE_PATTERNS.toneGateStatus = "/v1/tone-gate/status"` (GET,
OptionalAuthGuard). Token issuance-on-pass belongs to Story 29-3 (not now); the 35/38 guard-adoption
contract is recorded in both epics' `Incoming from Epic 29` sections (2026-12-14).

## Acceptance Criteria

- [x] A server-side `RequireToneGateGuard` denies a learner without a pass using the stable
      `TONE_GATE_REQUIRED` error contract — registered learners read `toneGatePassed` on `PhaseGate`;
      guests need a valid signed gate token. _Verify: controller/service unit tests on both branches._
      **2026-12-14:** guard exported by `GuardsModule`; deny 403
      `{ code: "TONE_GATE_REQUIRED", message: "Failed to access gated study queue" }`; registered
      with pass allowed; guest valid token allowed; tests pass.
- [x] The guard is applied to track-specific study-queue routes **only**; browsing, reading, freeform
      practice and gate retry stay open — asserted by a route-matrix test on both halves. _Verify: the
      queue half closes when a study-queue route exists (Epics 35/38); the open half is testable now
      once the guard exists._ **Partially delivered (2026-12-14) — open half verified, queue half
      pending Epics 35/38:** the open half is asserted (ungated probe route 200 for an unpassed guest);
      the guard is NOT global; the queue-half contract is recorded for Epics 35/38 and closes with
      their first study-queue route. **Re-sliced 2026-12-15 (completed for delivered scope):** the
      delivered guarantee — guard applied to study-queue routes only, never global, open half
      verified — is ticked; the **queue-half route-matrix verification moved to the first study-queue
      stories of Epics 35/38** (receiving obligation recorded in their `## Incoming from Epic 29`
      sections, recorded 2026-12-15).
- [x] Guests receive a server-signed, HttpOnly gate token on pass; the guard validates signature and
      TTL; no client-supplied boolean is accepted. _Verify: token issue/verify tests; tampered/expired
      token rejected._ **Partially delivered (2026-12-14) — signing and guard validation landed;
      issuance-on-pass pending Story 29-3:** owner-approved HttpOnly cookie `toneGateToken` with
      `{ scope: "tone_gate", env }` claims and 24 h TTL (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`),
      SameSite=Lax, Secure outside dev; tampered/expired/wrong-scope/wrong-env rejected; guard accepts
      only the signed cookie. Issuance-on-pass cookie set is Story 29-3 (per owner scope — not now).
      **Re-sliced 2026-12-15 (completed for delivered scope):** the delivered parts — server-signed
      HttpOnly token, signature/TTL validation, no client boolean — are ticked; the
      **issuance-on-pass cookie set moved to Story 29-3 ACs** (recorded 2026-12-15).
- [x] The contract for Epics 35 and 38 to apply the guard to their queues is documented and linked;
      no queue route is invented in this story. _Verify: contract note + links in the implementation
      doc; `ROUTE_PATTERNS` unchanged unless a gate route is added and declared there._ **2026-12-14:**
      contract in `epic-35.md` / `epic-38.md` `Incoming from Epic 29`; no queue route added;
      `ROUTE_PATTERNS.toneGateStatus` added and matched by the status endpoint.
- [x] The error payload does not leak the learner's score; the retry-with-guidance path stays open to
      an unpassed learner. _Verify: payload assertion._ **2026-12-14:** tests assert the exact
      `{ code, message }` payload (no score fields) and the open probe route stays 200.
- [x] No client flag, cookie, or header can grant the pass. _Verify: guard tests._ **2026-12-14:**
      guard + HTTP tests pass `toneGatePassed`/`passed` booleans in body/query/headers and an unsigned
      cookie — all denied 403.

## Business Rules

1. **Narrow lock:** only track-specific study queues are gated; everything else stays open.
2. **Server-side enforcement only** (BM-3); never a client flag.
3. **Guests may pass** and are never blocked by payment; a guest pass is server-verifiable through the
   signed token.
4. **Epic 29 ships the guard and contract; Epics 35/38 apply it** — the adoption contract is recorded
   in each epic's `Incoming from Epic 29` section (2026-12-14).
5. **The route-matrix queue half is cross-epic:** it closes when a queue route exists; the
   carry-forward is recorded in `epic-35.md` and `epic-38.md` under `Incoming from Epic 29`
   (2026-12-14).

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.2: `toneGatePassed` Field and `GATE_THRESHOLDS`** _(link to [`story-29-2-tone-gate-field-and-thresholds.md`](story-29-2-tone-gate-field-and-thresholds.md))_ (Predecessor — the field)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Predecessor — sets the pass)
- **Story 29.5: Guest Attempt Budget — 3 Scored Attempts, 4th → Self-Check Fallback** _(link to [`story-29-5-guest-attempt-budget.md`](story-29-5-guest-attempt-budget.md))_ (Sibling — guest path)
- **Epic 35: Standard HSK Loop** _(link to [`../../planning/epics/epic-35.md`](../../planning/epics/epic-35.md))_ (Consumer — applies the guard to its queue)
- **Epic 38: Fast Casual Loop** _(link to [`../../planning/epics/epic-38.md`](../../planning/epics/epic-38.md))_ (Consumer — applies the guard to its queue)
- **Epic 30: Goal-Based Router** _(link to [`../../planning/epics/epic-30.md`](../../planning/epics/epic-30.md))_ (Related — post-gate sequencing only; the router runs unguarded, owner decision Q10 approved 2026-12-15; corrected 2026-12-15)

## Implementation Status

- **Status**: completed — guard, error contract and guest token service landed 2026-12-14; re-sliced
  2026-12-15 for its delivered scope: AC2's queue-half route-matrix moved to Epics 35/38 and AC3's
  issuance-on-pass moved to Story 29-3 (both recorded as receiving obligations); the remaining ACs
  (guard, `TONE_GATE_REQUIRED` error contract, guest token signing/validation) are verified in code
  and tests 2026-12-15. **Preserved history (2026-12-14):** "in-progress — guard, error contract and
  guest token service landed 2026-12-14; AC2's queue half remains open pending Epics 35/38
  study-queue routes and AC3's issuance-on-pass remains open pending Story 29-3."
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: 73fa8636 — `feat(story-29-4): add RequireToneGateGuard and guest gate token`;
  fixes `f75e0106` — `fix(story-29-4): drop record casts, add status openapi and comments`
