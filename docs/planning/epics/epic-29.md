---
purpose: "Shared Pinyin & tone gate — the onboarding foundation that both tracks pass through, scored on isolated tone pairs. Carries MVP-04 and BM-3."
status: ratified
last-verified: 2026-12-12
type: planning
---

# Epic 29 — Shared Pinyin & Tone Gate _(Sprint 1-2, Foundation)_

**Goal:** every learner, guest included, passes one short pronunciation foundation before choosing a
track: Pinyin initials and finals, the four tones plus neutral, and 20 tone-pair drills. Passing it is
what unlocks track-specific study queues — and it is the only gate the product has.

**Carries:** MVP-04, and the BM-3 amendment it depends on.

**Boundary — IN:**

- **Wizard surface:** initials/finals reference, four tones plus neutral, then 20 tone-pair drills as
  minimal pairs. One task per step, one primary CTA, resumable.
- **Scoring from epic 31, tone-pair slice only.** `tone_gate_passed` derives from 31's scoring surface
  restricted to isolated two-syllable pairs. **No pass/fail stub may ship** — a gate that measures
  nothing is worse than no gate, so if 36 is not ready this epic waits.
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

**Rough AC (5):**

1. A new learner cannot reach a track-specific study queue without `tone_gate_passed`; every other route
   stays open (integration test on both halves).
2. The score comes from audio. With 36 unavailable, the epic does not close — asserted by a test that the
   gate has no fallback scoring path.
3. A guest completes the gate inside the 3+3 quota, on the third attempt at worst; a fourth attempt
   offers the self-check path rather than a hard stop.
4. A learner below threshold gets `retry with guidance`, and the guidance names the failing tone pairs.
5. BM-3 is in `business-model.md` in the same commit; a doc test asserts the gate's wording matches it.

**UI scope:** `UI: wizard archetype (one task per step, resumable) — resolves at BR against spine.`
Needs spine's `Stepper`, `AudioTransport`, `Waveform` and `ToneContour`; see the spine topic's gap Tier 1.

**Dependencies:** needs 28 (tone-pair and glue-word data) and 31 (the scorer), and BM-3 ratified in the same
commit. **Blocks:** 35 and 38 — the queues the gate opens.

**Close criteria:** story docs + impls; Storybook-first wizard; Tier 1 + Tier 2; verification artifact with
the gate-open/closed matrix, the guest quota evidence, and the BM-3 doc assertion.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
