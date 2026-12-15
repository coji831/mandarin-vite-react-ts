---
purpose: "ASR Pronunciation & Tone Feedback"
status: ratified
last-verified: 2026-12-15
type: planning
---

# Epic 31 — ASR Pronunciation & Tone Feedback _(N1)_ _(product-gated)_

**Goal:** Ship hybrid F0 + ASR speaking practice (A1 shadowing + A2 read-aloud) with scoring — product-gated on the Q11 validation pass.

**Boundary — IN:** hybrid F0 + ASR scoring seam (client YIN/WebAudio F0 + ASR phoneme alignment); formats A1 shadowing + A2 read-aloud (P7); pitch-overlay UI + score feedback; scoring auth-only + guest **demo quota 3+3 tries/day** (**P8/P18 re-framed**); product-gate = Q11 pass (iFlytek ISE / Azure zh-CN / FunASR / in-house hybrid shortlist — FV4/FV6; run approved, parallel).

**Boundary — NON-GOALS (OUT):** phoneme-level analytics → not v1; voice/video calls/avatar → not v1; vendor tone-error-rate promise → measured in-house (Q11), not a vendor claim.

**Rough AC (5):**

1. BE: ASR scoring endpoint (auth + guest 3+3/day server-enforced) returns pronunciation/tone feedback for A1 + A2.
2. FE: recording UI (mic, playback, pitch overlay) + score display for both formats; story/e2e with mocked ASR.
3. BE: hybrid seam — client F0 extracted and combined with ASR alignment; neutral-tone/tone-sandhi handling documented.
4. Gate: epic closes only after the Q11 validation-pass record is attached (per-vendor tone accuracy, F0 reliability, whisper degradation, safe threshold).
5. Guest: ASR scoring under demo quota (3+3) — no unbounded guest cost (L5).

**UI scope:** `UI: A1 shadowing + A2 read-aloud speaking UI (record/playback + pitch overlay + score feedback) — design spec TBD`.

**Dependencies:** needs 34 (gateway and quota) and 33 (soft: logs for debugging), and the Q11 validation pass. **Blocks:** 29 — the tone gate has no scorer without it.

**Close criteria:** BR/impl + Storybook-first speaking UI; Tier 1 + Tier 2; verification artifact = the Q11 evidence + threshold record (blocking AC 4).

---

## Incoming from Epic 29 (recorded 2026-12-15)

- **Recording/pitch-overlay UI component obligation (Epic 29 Story 29-6).** Story 29-6's drill step
  reuses Epic 31's recording/pitch-overlay UI via a provider slot. Measured 2026-12-15 against
  spine-react 0.10.0: `AudioTransport`, `Waveform` and `ToneContour` are not shipped/exported by the
  package, not re-exported through `apps/frontend/src/shared/components/index.tsx` and not in
  `.github/component-registry.json`; the local `ToneContourCard` is not registered either. Epic 31
  must land a **registered** recording/pitch-overlay component (spec-first registry entry) that
  Story 29-6 can compose through the provider slot. Recorded as a receiving obligation; Epic 31's
  scope is unchanged and it still blocks 29 (the tone gate has no scorer without it).

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
