---
purpose: "Shared Pinyin & tone gate — the onboarding foundation that both tracks pass through, scored on isolated tone pairs. Carries MVP-04 and BM-3."
status: ratified
last-verified: 2026-12-14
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
owns the 20-item minimal-pair dataset (Epic 28 never built it). **Blocks:** 30, 35 and 38 direct; 36 and
39 transitively via 35; 37 transitively via 30.

**Close criteria:** story docs + impls; gate wizard surface (shared-component stories only; surface
state matrix via RTL integration + a11y); Tier 1 + Tier 2; verification artifact with the gate-open/closed
matrix, the guest quota evidence, and the BM-3 doc assertion.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
