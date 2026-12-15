---
purpose: "Shared Pinyin & tone gate — the onboarding foundation that both tracks pass through, scored on isolated tone pairs. Carries MVP-04 and BM-3."
status: ratified
last-verified: 2026-12-15
type: planning
---

# Epic 29 — Shared Pinyin & Tone Gate _(Sprint 1-2, Foundation)_

> **Premise corrections applied 2026-12-14 — dependency verdict: WAIT for the scorer.** The scorer is
> **Epic 31** (not 36 — 36 is the Writing Practice Surface), and 31 needs Epic 34 and the Q11
> validation pass; the chain is **34 → 31 → Q11 → 29**. Under the owner proceed decision (2026-12-14)
> the non-scorer stories **29-0, 29-1, 29-2 and 29-4 landed** (measured 2026-12-14: `tone-gate` backend
> module, `ToneGateDrill` 20-row dataset, `PhaseGate.toneGatePassed`/`toneGatePassedAt`,
> `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`, `RequireToneGateGuard` + guest token; 16 backend
> modules); 29-3/29-5 remain blocked on 34 → 31 → Q11 and 29-6/29-7 are M2. BM-3 is already LOCKED in
> [business-model.md](../../business/business-model.md) (`:147`, owner-approved 2026-12-12). BR pack:
> [business requirements](../../business-requirements/epic-29-shared-pinyin-tone-gate/README.md) ·
> [implementation spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/README.md) ·
> [design spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md).

**Goal:** every learner, guest included, passes one short pronunciation foundation before choosing a
track: Pinyin initials and finals, the four tones plus neutral, and 20 tone-pair drills. Passing it is
what unlocks track-specific study queues — and it is the only gate the product has.

**Carries:** MVP-04, and the BM-3 amendment it depends on.

**Boundary — IN:**

- **Wizard surface:** initials/finals reference, four tones plus neutral, then 20 tone-pair drills as
  minimal pairs. One task per step, one primary CTA, resumable.
- **Scoring from epic 31, tone-pair slice only.** `tone_gate_passed` derives from 31's scoring surface
  restricted to isolated two-syllable pairs. **No pass/fail stub may ship** — a gate that measures
  nothing is worse than no gate, so if 31 (the scorer) is not ready this epic waits — 31 itself waits on
  34 (quota substrate) and the Q11 validation pass.
- **The lock is narrow:** unpassed learners may browse, read, practise freeform, and retry the gate. Only
  track-specific study queues (`/study`-equivalent) are closed. Browsing is never gated, per L1's demo of
  all features.
- **Guests can pass it and are never blocked by quota.** 31's 3+3 daily quota applies to scoring calls,
  so the gate must succeed within three attempts or convert to a self-check fallback rather than
  trapping a guest.
- **Server-side enforcement** on the learner record; a client flag is not enforcement.
- **Failure path:** a learner who cannot hit the threshold after N attempts gets an explicit
  "review the tone pairs" path, not a dead end. The threshold value is a BR-time decision recorded in
  `GATE_THRESHOLDS`.

**Boundary — NON-GOALS (OUT):** A1 shadowing and A2 read-aloud (those stay 31's own tier); phoneme
analytics; any per-tone grading of connected speech.

**Gated milestones (roadmap re-slice principle 3, `epics-25-49.md:70`):**

- **M1 — Gate engine (blocked on 34 → 31 → Q11):** 29-1 20-item minimal-pair dataset; 29-2
  `toneGatePassed`/`toneGatePassedAt` on `PhaseGate` + `GATE_THRESHOLDS`; 29-3 scoring orchestrator
  over 31's tone-pair seam with no fallback scoring path; 29-4 `RequireToneGateGuard` + error contract
  - guest signed token; 29-5 guest attempt budget (≤3 scored attempts inside 3+3; 4th → self-check
    fallback).
- **M2 — Gate surface + verification (after M1):** 29-6 gate wizard surface (route `/learn/tone-gate`;
  shared-component stories only; surface state matrix via RTL integration + a11y; `ProgressBar` +
  step-position text per the Phase 2 design gate, owner-approved 2026-12-14); 29-7 verification
  artifact (gate-open/closed matrix, guest quota evidence, BM-3 doc assertion, no-fallback test
  evidence).

Slice 0 (29-0) is completed. The owner proceed decision (2026-12-14) scoped completion to the
non-scorer stories 29-0/29-1/29-2/29-4; 29-3/29-5 wait on 34 → 31 → Q11.

**Rough AC (5):**

1. A new learner cannot reach a track-specific study queue without `tone_gate_passed`; every other route
   stays open (integration test on both halves).
2. The score comes from audio. With 31 unavailable, the epic does not close — asserted by a test that
   the gate has no fallback scoring path.
3. A guest completes the gate inside the 3+3 quota, on the third attempt at worst; a fourth attempt
   offers the self-check path rather than a hard stop.
4. A learner below threshold gets `retry with guidance`, and the guidance names the failing tone pairs.
5. BM-3 is already locked in `business-model.md` (`:147`, owner-approved 2026-12-12); a doc test asserts
   the gate's wording matches the locked BM-3.

**UI scope:** `UI: wizard archetype (one task per step, resumable) — resolves at BR against spine.`
Component list confirmed against the tree on 2026-12-14: spine-react 0.10.0 ships `Stepper` (not
re-exported through `apps/frontend/src/shared/components/index.tsx`) and does not ship `AudioTransport`,
`Waveform` or `ToneContour`, so the drill-step recording/pitch overlay is Epic 31's UI; local
`ToneContourCard`, `TonePairDrills` and `BlueprintStepper` exist under
`apps/frontend/src/features/foundations/components/` but are not in `.github/component-registry.json`.
The Phase 2 design gate (owner-approved 2026-12-14) resolves the surface: `ProgressBar` + step-position
text instead of spine `Stepper`; 14 registry components; no local component registration;
shared-component stories only (no page/feature story; surface states via RTL integration + a11y);
Epic 31's recording/pitch-overlay UI via a provider slot; `provenance: none`; route `/learn/tone-gate`.
The "spine topic gap Tier 1" pointer is superseded by the confirmed list in the
[design spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md).

**Dependencies:** needs 31 (the scorer), which needs 34 (quota substrate) and the Q11 validation pass —
the chain is 34 → 31 → Q11 → 29; BM-3 is already locked (`business-model.md:147`, 2026-12-12). Epic 29
owns the 20-item minimal-pair dataset (Epic 28 never built it). **Blocks:** 35 and 38 direct (the gate opens their track-specific study queues); 36, 37 and 39 transitively via 35 (37's `Dependencies` line lists 35). Epic 29 is **not** an authorization dependency for 30 — the goal router is unguarded (post-gate sequencing only, Q10 approved 2026-12-15); 37 is not blocked via 30 but is transitively blocked via 35. Not exhaustive — 40, 41, 42, 47, 48 and 49 inherit the gate transitively through 35/38. _(Corrected 2026-12-15: the former "Blocks: 30, 35 and 38 direct; 36 and 39 transitively via 35; 37 transitively via 30" was stale; then corrected again to name 37's actual path via 35.)_

**Close criteria:** story docs + impls; gate wizard surface (shared-component stories only; surface
state matrix via RTL integration + a11y); Tier 1 + Tier 2; verification artifact with the gate-open/closed
matrix, the guest quota evidence, and the BM-3 doc assertion.

## Incoming from Epic 30 (recorded 2026-12-15)

- **Scope moved from Epic 30 (2026-12-15).** Story 30.7 (post-gate flow wiring) was moved here when
  Epic 30 closed its M1 scope (Story 30.7 is `deferred` in the Epic 30 pack). Owner-approved wording
  (Q10, option C1, 2026-12-15): UX sequencing only — no router guard. Story 30.7 AC summary carried
  here: (1) when Story 29-6 lands `/learn/tone-gate`, the gate pass CTA links to
  `/learn/goal-router` when `track` is null, and the router surface links to `/learn/tone-gate`
  when the gate is unpassed; (2) gate pass state is read from the existing
  `GET /v1/tone-gate/status` (`toneGateStatus: "/v1/tone-gate/status"`, `ROUTE_PATTERNS:37`) when
  needed — no new route is invented; (3) the router is not guarded and does not redirect on
  `toneGatePassed` (`RequireToneGateGuard` stays on Epics 35/38 study queues only); (4) no redirect
  loops and no automatic first-run redirect added to login/register; (5) dependency truth recorded —
  blocked on Story 29-6 (`/learn/tone-gate`, planned) and real pass state from 29-3/29-5, themselves
  blocked on 34 → 31 → Q11.
- **Cross-reference in Story 29.6 (recorded 2026-12-15).** The gate surface links to
  `/learn/goal-router` when `track` is null, and the router links back to `/learn/tone-gate` when
  unpassed — recorded in the Story 29.6 BR and implementation docs (moved from Epic 30 Story 30.7,
  2026-12-15). Story 29.6 stays `planned`; no 29-6 AC is ticked.
- **No router guard on Epic 30's side.** Epic 30's `/learn/goal-router` renders unguarded and has no
  `/learn/tone-gate` link in M1 (verified 2026-12-15, Story 30.5); `RequireToneGateGuard` remains on
  Epics 35/38 track-specific study queues only.

---

## Incoming from Epic 28 (recorded 2026-12-15)

- **The tone gate's own model — deferred from Epic 28 to Epic 29.** The Epic 28 deferral register
  (`docs/business-requirements/epic-28-hsk-dataset/README.md`, recorded 2026-12-14) recorded "The tone
  gate's own model (which does not exist yet)" with receiver **Epic 29**. This section is the receiving
  record (added 2026-12-15). No tone-gate model exists in the tree; the model/receiver work is this
  epic's Story 29-3 orchestrator over Epic 31's tone-pair scoring seam (blocked on 34 → 31 → Q11).
  Epic 29 still owns its own 20-item minimal-pair dataset (Epic 28 never built it).

## Planning reconciliation (recorded 2026-12-15)

Owner-approved fix pass on the Epic 27–30 planning docs (2026-12-15). **Epic 29 stays `in-progress` and
NOT CLOSED** (blocked on 34 → 31 → Q11). The scope re-slices below follow the Epic 30 Story 30-5 AC9
precedent.

- **29-2 AC4 re-sliced:** the delivered part ("never set from a client request body; no client write")
  stays in Story 29-2 (completed); the "only the gate orchestrator (29.3) writes it server-side" clause
  moved to **Story 29-3 ACs** (planned, blocked).
- **29-4 re-sliced and completed for its delivered scope:** the guard, `TONE_GATE_REQUIRED` error
  contract, guest gate token signing/validation and `GET /v1/tone-gate/status` shipped (verified in the
  tree 2026-12-15: `apps/backend/src/nest/guards/require-tone-gate.guard.ts`,
  `guards.module.ts:29-30`; the guard is mounted on no production route yet). AC2's queue-half
  route-matrix verification moved to **Epics 35/38** first study-queue stories (receiving note recorded
  in their `## Incoming from Epic 29` sections); AC3's guest-token issuance-on-pass moved to
  **Story 29-3 ACs**.
- **29-6 ACs added for the moved Epic 30 Story 30.7 clauses:** while the gate is unpassed the router
  links to `/learn/tone-gate`; the gate pass CTA links to `/learn/goal-router` when `track` is null;
  the router-side edit is noted; no router guard (Q10 approved 2026-12-15). The Epic 31 registered
  recording/pitch-overlay component obligation is recorded in [epic-31.md](epic-31.md)
  `## Incoming from Epic 29 (recorded 2026-12-15)`; 29-6 stays `planned`/blocked.
- **29-3 ACs added for the moved clauses** (sole server-side writer of `toneGatePassed`; guest token
  issuance-on-pass) — still blocked on 31/34/Q11.
- **Epic AC5–AC7 under-claim corrected (2026-12-15):** AC5 (BM-3 doc test, 29-0), AC6
  (`GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`, 29-2) and AC7 (20-row
  `content/seed/phase2/tone-gate-drills.json`, 29-1) are ticked in the BR README with their delivered
  evidence; Epic 29 stays in-progress and NOT CLOSED.
- **`Blocks:` line corrected** (above).

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
