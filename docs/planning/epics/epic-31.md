---
purpose: "ASR Pronunciation & Tone Feedback"
status: ratified
last-verified: 2026-12-17
type: planning
epic-status: completed
dependencies: [29, 30]
---

# Epic 31 — ASR Pronunciation & Tone Feedback _(N1)_ _(product-gated)_

> **Closed 2026-12-17 on its M1 (31-2–31-10).** M2 — the vendor scorer and the Q11 validation-pass record (AC4) — is the owner-gated milestone tracked in 31-1 and is not part of this close.

**Goal:** Ship hybrid F0 + ASR speaking practice (A1 shadowing + A2 read-aloud) with scoring. **M1** builds the scoring seam, the gate and the speaking UI against a fixture scorer and closes on its own stories; **M2** wires the vendor scorer, gated on the owner's Q11 validation-pass record (A36).

**Carries:** MVP-04's gate surface (Epic 29 shipped the substrate; the surface moved here 2026-12-16) and PoC 1 (tone grading, ADR-04).

**Gated milestones (closure contract clause 6 — a blocked epic splits M1/M2):**

- **M1 — seam + gate + speaking UI (closable without Q11):** the scoring seam contract in
  `packages/shared-types` (this epic owns it and lands it as its first story; consumers import the type),
  with the route contract `ROUTE_PATTERNS.toneGateAttempts = "/v1/tone-gate/attempts"` (owner-approved
  29-3 route, not yet declared — `packages/shared-constants/src/index.js:7`) and the error-contract entry
  `SPEECH_API_LATENCY_EXCEEDED` (504) in `ERROR_MESSAGES` (`packages/shared-constants/src/index.js:154`)
  landed in the same first story (clause 3). **The ASR guest attempt budget is this epic's own contract:**
  `toneGateAttemptBudget` in `packages/shared-types` + the per-guest attempt counter in the scoring
  module — the 3+3 daily scoring quota and the three-scored-attempt sub-cap (AC5/AC7). 31 owns that
  counter and consumes no other epic's quota (re-measured 2026-12-17: the `34 → 31` edge is removed and
  the ASR row leaves 34's quota table). `/v1/speaking/status` and `/v1/speaking/log` stay the Speaking
  Guardrail's research contracts (Stage 4 API contracts §5; Epic 37) — 31 does not claim those two paths.
  The moved 29-3 orchestrator, 29-5 guest attempt budget and 29-6 gate wizard surface; the
  recording/pitch-overlay UI + score feedback (AC1–AC3, AC5–AC12) with a **fixture scorer** injected
  through the seam in tests; ephemeral audio, the < 1.5 s latency contract with the 504, UI-FIX-07 states
  and POST idempotency. **Q11 is not an M1 close condition** — Q11 is an owner exit condition, not an epic.
- **M2 — vendor scorer (owner gate: the Q11 record):** wire the shortlisted vendor scorer behind the same
  seam and close **AC4** — the six-element validation record attached and accepted by the owner (per-vendor
  tone accuracy, F0 reliability, neutral-tone/tone-sandhi, whisper/low-volume degradation, pre-registered
  threshold, per-score cost; OI-7). Until the record is accepted the §2 premium-AI pair ships
  conversation-only (A36) and the tone gate cannot be passed in production — no fallback scoring path
  exists (AC6). Epics 35/38 close on the shipped guard plus fixture gate state (closure contract clauses
  2 and 5); their study queues become passable in production when M2 lands.

**Boundary — IN:** hybrid F0 + ASR scoring seam (client YIN/WebAudio F0 + ASR phoneme alignment); formats A1 shadowing + A2 read-aloud (P7); pitch-overlay UI + score feedback; scoring auth-only + guest **demo quota 3+3 tries/day** (**P8/P18 re-framed**); product-gate = Q11 pass (iFlytek ISE / Azure zh-CN / FunASR / in-house hybrid shortlist — FV4/FV6; run approved, parallel). **Moved from Epic 29 (2026-12-16 — the gate's closing half):** Story 29-3 scoring orchestrator (sole server-side writer of `toneGatePassed`; guest token issuance-on-pass; no fallback scoring path); Story 29-5 guest attempt budget (≤3 scored attempts inside 3+3; 4th → self-check); Story 29-6 gate wizard surface (route `/learn/tone-gate`; shared-component stories only; surface state matrix via RTL integration + a11y; `Progress` + step-position text); plus the guest-quota and no-fallback half of the 29-7 verification artifact. **Ephemeral audio (F-02, recorded 2026-12-16):** raw tone-pair audio is streamed over TLS for scoring and **discarded immediately after the score** — it is never stored, cached, shared or written as an object (no audio object in storage or DB); the score is the only retained artefact. **Latency budget (PoC-1; F-03):** p95 round trip **< 1.5 s** for an isolated tone pair; a round trip above 1.5 s returns **504 `SPEECH_API_LATENCY_EXCEEDED`**.

**Boundary — NON-GOALS (OUT):** phoneme-level analytics → not v1; voice/video calls/avatar → not v1; vendor tone-error-rate promise → measured in-house (Q11), not a vendor claim.

**Rough AC (5):**

1. BE: ASR scoring endpoint (auth + guest 3+3/day server-enforced) returns pronunciation/tone feedback for A1 + A2.
2. FE: recording UI (mic, playback, pitch overlay) + score display for both formats; story/e2e with mocked ASR.
3. BE: hybrid seam — client F0 extracted and combined with ASR alignment; neutral-tone/tone-sandhi handling documented (M1: the seam-level rule set, exercised by the fixture scorer; the vendor failure-mode quantification is AC4's M2 record — recorded 2026-12-16).
4. **M2 gate (not an M1 close condition):** the Q11 validation-pass record is attached and owner-accepted (per-vendor tone accuracy, F0 reliability, whisper degradation, safe threshold; OI-7).
5. Guest: ASR scoring under demo quota (3+3) — no unbounded guest cost (L5).

**Moved-story AC (from Epic 29, 2026-12-16):**

6. BE: the scoring orchestrator is the sole server-side writer of `toneGatePassed` / `toneGatePassedAt` (from 29-3; Story 29-2 AC4's moved clause) and has **no fallback scoring path** — with the scorer unavailable the gate errors, never passes (Epic 29 AC2).
7. BE: the guest attempt budget caps at three scored attempts inside the 3+3 daily quota; a fourth attempt within the same quota window makes no scoring call and offers the **self-check guidance path** (review the tone pairs) — **guidance only: it never sets `toneGatePassed`, issues no token and opens no queue**; the scored attempts resume after the daily quota resets, and **the guest may retake the scored gate after the daily quota resets — the self-check never closes the route permanently** (S-08 + F-14, recorded 2026-12-16; from 29-5; Epic 29 AC3).
8. FE: the gate wizard surface at `/learn/tone-gate` — initials/finals reference, four tones plus neutral, 20 tone-pair drills, one task per step, resumable, retry guidance naming the failing tone pairs (from 29-6; Epic 29 AC4); the moved Epic 30 Story 30.7 link clauses: the gate pass CTA links to `/learn/goal-router` when `track` is null, and the router surface links to `/learn/tone-gate` when the gate is unpassed — **a link-only edit to the shipped Epic 30 router, no guard** (Q10 approved 2026-12-15).

**Dual-path acceptance AC (F-01/F-02/F-03/F-08/F-14, recorded 2026-12-16):**

9. BE: **ephemeral audio** — raw tone-pair audio is discarded after scoring; a test asserts no audio object is written (no storage object, no DB blob, no cache entry) and the score is the only retained artefact (F-02).
10. BE: **latency contract** — p95 round trip < 1.5 s for an isolated tone pair (contract test against the fixture scorer; the vendor round trip is measured in the Q11 record, M2); a round trip above 1.5 s returns 504 `SPEECH_API_LATENCY_EXCEEDED` (F-03, PoC-1).
11. FE: **UI-FIX-07** — the evaluating spinner state while the score is in flight (< 1.5 s) and a self-check retry fallback on > 1.5 s / 504 `SPEECH_API_LATENCY_EXCEEDED`; the gate wizard's drill step uses the same evaluating/retry state.
12. BE: **scoring POST idempotency** — a retried scoring request with the same idempotency key returns the stored result with no second scoring call and no second quota charge (F-08).

**UI scope:** `UI: A1 shadowing + A2 read-aloud speaking UI (record/playback + pitch overlay + score feedback) — design spec TBD`, plus the moved 29-6 gate wizard surface (wizard archetype; 14 registry components; route `/learn/tone-gate`; the Phase 2 design gate, owner-approved 2026-12-14, is recorded in the Epic 29 design spec).

**Dependencies:** needs 29 (shipped gate substrate: `PhaseGate.toneGatePassed`, `GATE_THRESHOLDS`, `RequireToneGateGuard`, `TONE_GATE_REQUIRED`, guest token) and 30 (shipped; the moved 29-6 edits the router-side link only — no guard) — **no live epic dependency**; every number on this line is lower than 31 (rule: a dependency sits behind the epic). **Blocks:** 35 and 38 (M1's seam and the moved 29-3/29-5/29-6 are the tone-gate prerequisite before their track-specific study queues can be tested open); 36, 37, 39, 40, 41, 42, 47 follow transitively; 48 is the release gate. _(Rewritten 2026-12-16: 31 took ownership of the moved 29-3/29-5/29-6 from Epic 29, so 31 now blocks 35/38 rather than Epic 29 blocking on 31. Q11 removed from this line the same day: Q11 is an owner exit condition, not an epic — it gates M2, see `## Gated milestones`, and no epic closes on it. The "33 (soft: logs for debugging)" edge was removed 2026-12-16 — clause 2: no 31 story or AC consumes a 33 artefact. **Re-measured 2026-12-17:** the `34` edge was removed — 31 owns the ASR guest attempt budget itself (`toneGateAttemptBudget` + the attempt counter); 34's `IAIQuota` and quota table no longer cover ASR, so no dependency sits ahead of this epic.)_

**Close criteria:** BR/impl + Storybook-first speaking UI; Tier 1 + Tier 2; **M1 verification artifact** = the moved gate evidence (guest-quota and no-fallback evidence from 29-7; gate-open/closed matrix) with the seam contract and the fixture-scorer tests. The Q11 evidence + threshold record is the **M2 gated-milestone record** (AC4), not a close condition of the epic — 31 closes on M1's own stories (clauses 1 and 6; corrected 2026-12-16: "M2's close record" read as a second close condition).

---

## Amendments in force (BR)

- **A36 — defer on Q11 (tightened to tone) + pitch-contour-first** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  Q11 must validate **tone grading**, not generic ASR. On pickup, the speaking UI must be
  **pitch-contour-first** (visual F0 overlay — the only feedback with direct tone-efficacy evidence),
  and any dense list the speaking surface shows follows the #10 data-density contract in
  [`docs/guides/design/uiux-fundamentals.md`](../../guides/design/uiux-fundamentals.md) (its §1 #10
  bullet + "the two genuinely deferred items": `tabular-nums`, status via roles, row-height tokens). The
  speaking surface carries no dense-scan requirement of its own. Until Q11 passes, the §2 premium-AI pair
  ships conversation-only. Applied at BR time; the amendment wins where it conflicts with the body.
  _(Premise corrected 2026-12-16: the amendment's "pre-written #10 dense-data spec" does not exist —
  `data-density-spec.md` was retired 2026-10-31, recorded at `uiux-fundamentals.md:41`; the contract is
  that bullet, not a separate document to consume.)_

## Incoming from Epic 29 (recorded 2026-12-15)

- **Recording/pitch-overlay UI component obligation (Epic 29 Story 29-6).** Story 29-6's drill step
  reuses Epic 31's recording/pitch-overlay UI via a provider slot. Measured 2026-12-15 against
  spine-react 0.10.0: `AudioTransport`, `Waveform` and `ToneContour` are not shipped/exported by the
  package and not in `.github/component-registry.json` (re-measured 2026-12-16: spine components are imported
  directly from `@coji831/spine-react` and the barrel re-exports none of them, so the package's export
  list is the criterion); the local `ToneContourCard` is not registered either. Epic 31
  must land a **registered** recording/pitch-overlay component (spec-first registry entry) that
  Story 29-6 can compose through the provider slot. **Ownership update (2026-12-16):** Stories 29-3,
  29-5 and 29-6 moved into Epic 31 (the 29 → 31 re-slice, recorded in [epic-29.md](epic-29.md)), so
  the provider slot and the registered component are both Epic 31's; Epic 29 closes on its shipped M1
  and no longer blocks on 31.

### Moved stories (recorded 2026-12-16)

- **From Epic 29:** 29-3 scoring orchestrator, 29-5 guest attempt budget, 29-6 gate wizard surface,
  and the guest-quota/no-fallback half of the 29-7 verification artifact. The story BR/impl documents
  stay in the Epic 29 pack until this epic's BR pack is authored; this file is the owning record.
- **Component name (re-measured 2026-12-16):** the Phase 2 design gate's step indicator is spine's
  `Progress` + step-position text. The Epic 29 BR pack still writes the pre-2026-12-16 local alias
  `ProgressBar`; that alias no longer exists (spine is imported directly, and `.github/component-registry.json`
  lists `Progress`). The same list's `EmptyState` entry is the registry key `Empty` (spine export; the
  story folder keeps the old name), so the 14 registry components resolve as `Progress` and `Empty`
  in the current tree.
- **From Epic 30 Story 30.7 (travelled with 29-6):** the post-gate link clauses — the gate pass CTA
  links to `/learn/goal-router` when `track` is null and the router surface links to
  `/learn/tone-gate` when the gate is unpassed; a link-only edit to the shipped Epic 30 router, no
  guard (`GET /v1/tone-gate/status` is read; no new route; no redirect loops).

## Incoming from Epic 30 (recorded 2026-12-16)

- **`GuestGoalChoice.syllabusPreference` typing fix (S-16 owner assignment).** Epic 30's optional M1
  re-review LOW item — narrow `GuestGoalChoice.syllabusPreference` to `GoalSyllabusPreference | null` —
  was assigned to Story 29-6, now owned by this epic (Epic 30's `## Planning reconciliation`, recorded
  2026-12-15). It travels with the moved 29-6 gate wizard story.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **Gate scoring endpoint path** → `POST /v1/tone-gate/attempts` (`ROUTE_PATTERNS.toneGateAttempts`, the
  owner-approved 29-3 route decision), not the research's `POST /v1/onboarding/tone-evaluate`; the repo
  route decision governs and 31 declares it. Source: `docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-3-scoring-orchestrator.md:29-30`;
  research Stage 4 API contracts (`tone-evaluate` returns `passed`, `detected_tone_numbers`, `latency_ms`,
  `self_check_eligible` on >1.5 s).
- **Speaking UI route + constant** → `/learn/speaking`, `learn_speaking = learn_page + "/speaking"` in
  `apps/frontend/src/shared/constants/paths.ts` (snake_case constant → kebab-case path, as
  `learn_goal_router` → `/learn/goal-router`); a `.github/page-inventory.json` entry with archetype
  `detail`, mode `focus`. Source: `docs/guides/design/page-archetypes.md:58` ("Speaking / ASR … Focus …
  `detail` — media controls; non-color feedback"). No doc pins a different path; owner confirm below.
- **Speaking UI design spec** → resolves at BR time against spine (spine adoption track, `epics-25-49.md`
  §Design-System) — not an owner gate; archetype `detail` Focus, and tone feedback pairs tone colour with
  an explicit tone number or pitch-contour glyph (research Stage 3 design-system rules, "Non-Color-Only
  Tone & State Accessibility").
- **Gate wizard component set** → the Epic 29 design-spec Phase 2 gate (owner-approved 2026-12-14), 14
  registry components; current registry names are `Progress` and `Empty` (`ProgressBar` / `EmptyState`
  are old aliases). Source: `docs/issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md:234,358`;
  `.github/component-registry.json`.
- **What "3+3" means** → 3× A1 + 3× A2 tries/day per guest (P8/P18 re-framing). The gate's sub-budget
  is at most 3 scored gate attempts inside that quota; the 4th attempt makes 0 scorer calls → self-check
  guidance (never a pass); scored attempts resume after the daily reset. Source: `docs/business/business-model.md:60,164`;
  `docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-5-guest-attempt-budget.md` (owner-approved 2026-12-14).
- **Guest quota-exhausted CTA** → the `GuestUpsell` registry component with the business-model §5
  value-moment copy ("register to continue / lift the demo quota"), at the post-ASR and post-quota-exhausted
  moments; no paywall; the self-check path stays open and the guest may retake on reset (AC7). Source:
  `business-model.md:89-92`; `.github/component-registry.json` (`GuestUpsell`).
- **The ASR guest attempt budget and charge-once** → **31 owns both**: `toneGateAttemptBudget` in
  `packages/shared-types` + the per-guest attempt counter in the scoring module (3+3 daily scoring quota;
  the three-scored-attempt sub-cap — "3× A1 + 3× A2 tries/day", `business-model.md:60,104`). The
  idempotency store is 31's POST: `Idempotency-Key` is the research's retry header for mutating
  endpoints; a replay returns the stored result with no second scoring call and no second count. 34's
  `IAIQuota` covers the AI-generation bucket, conversation and TTS only (not ASR). Source: closure
  contract clauses 3–4; research Stage 4 API contracts (Idempotency-Key); `business-model.md:60,104`.
- **Ephemeral audio, latency, fixture scorer** → audio streamed over TLS and discarded immediately after
  the <1.5 s score, never stored or shared (research Stage 4 Access Control, m22); >1.5 s → 504
  `SPEECH_API_LATENCY_EXCEEDED` with self-check fallback; the research's own IaC doc prescribes a
  deterministic mock adapter ("simulates pass, fail, and >1.5 s 504 timeout"), so the M1 fixture scorer is
  the pack's design. Source: research Stage 4 Access Control; Stage 4 API contracts; Stage 4 IaC doc.
- **Q11 record** → owner-side, parallel; OI-7 fixes its six contents (per-vendor tone accuracy on isolated
  syllables/words, F0 reliability across a device/browser/mic matrix, neutral-tone + tone-sandhi failure
  modes, whisper/low-volume degradation, pre-registered threshold, per-score cost confirming the $0.12/hr
  cap) and suggests `docs/knowledge-base/data/q11-asr-validation.md`; the tone leg must be tone-capable
  (Azure tone/prosody is en-US-only; iFlytek returns tone-numbered syllables). Source: `docs/planning/open-items-oi-1-10.md:64`.
- **Vendor shortlist and cost cap** → iFlytek ISE / Azure zh-CN (F0 free tier 5 hrs/mo; $1/audio hr
  standard STT) / FunASR self-host; run approved at ≈$3k engineering + ≤$500 cloud; $0.12/hr is a planning
  ceiling (≈7× Azure raw STT headroom). Source: OI-7:64; `business-model.md:112-114,123`;
  `docs/business/research/research-findings-2026.md:320-324`.

**Owner-only decisions:**

- **Confirm the speaking surface's route names** — `/learn/speaking` with `learn_speaking`, and the A1/A2
  scoring paths 31 adds to `ROUTE_PATTERNS` alongside `toneGateAttempts`. Convention supports them, but
  every Learn route in this plan has carried an owner approval (Q7 for `/learn/goal-router`;
  `/learn/tone-gate` 2026-12-14). **Default: approve `/learn/speaking` + `learn_speaking`, and A1/A2
  scoring paths under `/v1/speaking/*` other than `/v1/speaking/status` and `/v1/speaking/log` (Epic 37's).**
- **No other BR-time owner question.** The Q11 record acceptance is the declared M2 owner gate (AC4), not
  a BR choice; M1 does not wait on it.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
