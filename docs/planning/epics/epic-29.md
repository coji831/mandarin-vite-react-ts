---
purpose: "Shared Pinyin & tone gate — the onboarding foundation that both tracks pass through, scored on isolated tone pairs. Carries MVP-04 and BM-3."
status: ratified
last-verified: 2026-12-17
type: planning
epic-status: completed
dependencies: []
---

# Epic 29 — Shared Pinyin & Tone Gate _(Sprint 1-2, Foundation)_

> **Premise corrections applied 2026-12-14 — dependency verdict: WAIT for the scorer** _(superseded
> 2026-12-16: the re-slice below moved 29-3/29-5/29-6 to Epic 31 and Epic 29 closes on its shipped M1)_. The scorer is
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

> **Re-sliced 2026-12-16 — Epic 29 closes on its shipped M1.** Stories **29-3** (scoring orchestrator),
> **29-5** (guest attempt budget) and **29-6** (gate wizard surface) moved to **Epic 31**
> ([epic-31.md](epic-31.md)); the scorer/guest-quota half of the 29-7 verification evidence travels
> with them. Epic 29 keeps **29-0, 29-1, 29-2 and 29-4** and closes on them (AC5–AC7 ticked). Under
> the [closure contract](../README.md#closure-contract-epics-2749), no Epic 29 AC closes on a peer
> epic: AC1–AC4's moved verification clauses are recorded below.

> **Closed 2026-12-17 on its shipped M1 (29-0/29-1/29-2/29-4).** The moved 29-3/29-5/29-6 are Epic 31's; this epic's close record is its shipped gate substrate.

**Goal:** every learner, guest included, passes one short pronunciation foundation before choosing a
track: Pinyin initials and finals, the four tones plus neutral, and 20 tone-pair drills. Passing it is
what unlocks track-specific study queues — and it is the only gate the product has.

**Carries:** MVP-04, and the BM-3 amendment it depends on.

**Boundary — IN:**

- **Wizard surface (Story 29-6 — moved to Epic 31, recorded 2026-12-16):** initials/finals reference,
  four tones plus neutral, then 20 tone-pair drills as minimal pairs. One task per step, one primary
  CTA, resumable. **No stored recordings (F-02, recorded 2026-12-16):** tone-pair audio is ephemeral —
  streamed for scoring and discarded after the score; the wizard never stores raw audio. The drill
  step's evaluating spinner state (< 1.5 s) and retry fallback on > 1.5 s / 504
  `SPEECH_API_LATENCY_EXCEEDED` are **UI-FIX-07**, built in Epic 31 (F-03).
- **PII isolation (F-07, recorded 2026-12-16):** the gate token and tone-gate submissions carry no PII;
  no raw audio is retained (ephemeral audio above); `encrypted_pii_profile` is not touched by the gate.
- **Scoring from Epic 31, tone-pair slice only (Story 29-3 — moved to Epic 31, recorded 2026-12-16).**
  `tone_gate_passed` derives from 31's scoring surface restricted to isolated two-syllable pairs. **No
  pass/fail stub may ship** — a gate that measures nothing is worse than no gate. The scorer story is
  Epic 31's and closes there under the [closure contract](../README.md#closure-contract-epics-2749);
  Epic 29 ships the substrate only (the `toneGatePassed` column and `RequireToneGateGuard`) and closes
  without waiting on 31.
- **The lock is narrow:** unpassed learners may browse, read, practise freeform, and retry the gate. Only
  track-specific study queues (`/study`-equivalent) are closed. Browsing is never gated, per L1's demo of
  all features.
- **Guests can pass it and are never blocked by quota (the guest attempt budget is Story 29-5 — moved
  to Epic 31, recorded 2026-12-16; the guest token and guard are shipped M1, 29-4).** The 3+3 daily
  scoring quota applies to scoring calls; a guest has up to three scored attempts inside it. A fourth attempt within the same quota
  window makes **no scoring call** and offers the **self-check guidance path** (review the tone pairs) —
  guidance only: it **never sets `toneGatePassed`, issues no token and opens no queue**. The scored
  attempts resume after the daily quota resets (S-08, recorded 2026-12-16). No self-check, self-report
  or stub may pass the gate — a gate that measures nothing is worse than no gate.
- **Server-side enforcement** on the learner record; a client flag is not enforcement.
- **Failure path:** a learner who cannot hit the threshold after N attempts gets an explicit
  "review the tone pairs" path, not a dead end. The threshold value is a BR-time decision recorded in
  `GATE_THRESHOLDS`.

**Boundary — NON-GOALS (OUT):** A1 shadowing and A2 read-aloud (those stay 31's own tier); phoneme
analytics; any per-tone grading of connected speech.

**Gated milestones (roadmap re-slice principle 3, `epics-25-49.md:70`):**

- **M1 — Gate substrate (shipped; Epic 29 closes on this):** 29-0 BR pack + BM-3 doc test; 29-1
  20-item minimal-pair dataset; 29-2 `toneGatePassed`/`toneGatePassedAt` on `PhaseGate` +
  `GATE_THRESHOLDS`; 29-4 `RequireToneGateGuard` + `TONE_GATE_REQUIRED` error contract + guest signed
  token.
- **Moved to Epic 31 (2026-12-16):** 29-3 scoring orchestrator; 29-5 guest attempt budget; 29-6 gate
  wizard surface (route `/learn/tone-gate`; shared-component stories only; surface state matrix via RTL
  integration + a11y; `ProgressBar` + step-position text per the Phase 2 design gate, owner-approved
  2026-12-14). **29-7 verification artifact** is split: the shipped-M1 evidence is Epic 29's close
  record; the guest-quota and no-fallback evidence moves to Epic 31 with 29-3/29-5.

Slice 0 (29-0) is completed. The owner proceed decision (2026-12-14) scoped completion to the
non-scorer stories 29-0/29-1/29-2/29-4; the 2026-12-16 re-slice moved the scorer-dependent stories to
Epic 31 so Epic 29 closes on its shipped M1.

**Rough AC (5 in this file; AC6–AC7 live in the BR README):**

1. **Shipped M1 (guard half, 29-0/29-1/29-2/29-4):** a new learner cannot reach a track-specific study
   queue without `tone_gate_passed`; every other route stays open. Epic 29 closes on the guard-half
   enforcement tests delivered here; the study-queue half is verified by the Epics 35/38 first
   study-queue story route-matrix test (receiving obligation recorded 2026-12-15).
2. **(Moved to Epic 31 — 29-3 scoring orchestrator, recorded 2026-12-16; Epic 31 AC6.)** The score comes
   from audio and the gate has no fallback scoring path — with the scorer unavailable the gate errors,
   never passes. Epic 29 does not close on this AC.
3. **(Moved to Epic 31 — 29-5 guest attempt budget, recorded 2026-12-16; Epic 31 AC7.)** A guest
   completes the gate inside the 3+3 quota, on the third scored attempt at worst; a fourth attempt
   offers the self-check guidance path rather than a hard stop — guidance only, never setting
   `toneGatePassed`, issuing no token and opening no queue; scored attempts resume after the daily
   quota resets (S-08, recorded 2026-12-16). Epic 29 does not close on this AC.
4. **(Moved to Epic 31 — 29-6 gate wizard surface, recorded 2026-12-16; Epic 31 AC8.)** A learner below
   threshold gets `retry with guidance`, and the guidance names the failing tone pairs. Epic 29 does
   not close on this AC.
5. **Shipped M1 (29-0):** BM-3 is already locked in `business-model.md` (`:147`, owner-approved
   2026-12-12); a doc test asserts the gate's wording matches the locked BM-3 — including "every
   visitor, guest included, may pass it": a guest may retake the scored gate after the daily quota
   resets, and the self-check never closes the route permanently (F-14, recorded 2026-12-16).

_Where AC5–AC7 live:_ Epic AC5 is the BM-3 doc test above (29-0); Epic AC6
(`GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`, 29-2) and Epic AC7 (the 20-row
`content/seed/phase2/tone-gate-drills.json`, 29-1) are ticked with their delivered evidence in the
[BR README](../../business-requirements/epic-29-shared-pinyin-tone-gate/README.md). All three are shipped
M1; Epic 29 closes on them and on the guard evidence for AC1.

_Re-slice closure (recorded 2026-12-16):_ Epic 29 closes on its shipped M1 stories **29-0, 29-1, 29-2
and 29-4**, with AC5–AC7 ticked on their delivered evidence. The remaining verification clauses do not
stay here under the [closure contract](../README.md#closure-contract-epics-2749):
**AC1** — the study-queue half is verified by the Epics 35/38 first study-queue story route-matrix test
(receiving obligation recorded 2026-12-15, moved from Story 29-4 AC2); the guard's enforcement tests
are the delivered evidence inside Epic 29. **AC2, AC3 and AC4** — verification moved with Stories
29-3 (scoring orchestrator), 29-5 (guest attempt budget) and 29-6 (gate wizard surface) to **Epic 31**.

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

**Dependencies:** none — Epic 29 closes on its shipped M1 (29-0, 29-1, 29-2, 29-4); it no longer waits
on 34 → 31 → Q11 (the 2026-12-16 re-slice moved 29-3/29-5/29-6 to Epic 31). BM-3 is already locked
(`business-model.md:147`, 2026-12-12). Epic 29 owns the 20-item minimal-pair dataset (Epic 28 never
built it). **Blocks:** 31 (the moved 29-3/29-5/29-6 build on the shipped gate substrate), 35 and 38
direct (the gate opens their track-specific study queues); 36, 37 and 39 transitively via 35 (37's
`Dependencies` line lists 35). Epic 29 is **not** an authorization dependency for 30 — the goal router
is unguarded (post-gate sequencing only, Q10 approved 2026-12-15); 30 is shipped and the router-side
link edit moved with 29-6 to Epic 31 (link only, no guard). Not exhaustive — 40, 41, 42, 47, 48 and 49
inherit the gate transitively through 35/38. _(Rewritten 2026-12-16: the scorer dependency and the
29-6 → 30 link note moved to Epic 31; the 2026-12-15 wording stood before the re-slice.)_

**Close criteria (M1 only — 29-0, 29-1, 29-2, 29-4; 29-3/29-5/29-6 moved to Epic 31, recorded
2026-12-16):** story docs + impls for the shipped M1 stories; Tier 1 + Tier 2; verification artifact
with the guard's enforcement tests (the gate-open/closed matrix for the guard), the 20-row minimal-pair
dataset, the `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` assertion and the BM-3 doc assertion.
The gate wizard surface, the guest quota evidence and the no-fallback evidence are Epic 31's close
criteria.

## Incoming from Epic 30 (recorded 2026-12-15)

_(Superseded 2026-12-16: the 29 → 31 re-slice moved Story 29-6 — with the 30.7 link clauses — to Epic
31; the `29-6 → 34 → 31 → Q11` chain is retired and Epic 31's AC8 carries the link clauses.)_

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
  epic's Story 29-3 orchestrator over Epic 31's tone-pair scoring seam (Story 29-3 moved to Epic 31,
  recorded 2026-12-16). Epic 29 still owns its own 20-item minimal-pair dataset (Epic 28 never built it).

## Planning reconciliation (recorded 2026-12-15)

Owner-approved fix pass on the Epic 27–30 planning docs (2026-12-15). **Epic 29 stays `in-progress` and
NOT CLOSED** (blocked on 34 → 31 → Q11). The scope re-slices below follow the Epic 30 Story 30-5 AC9
precedent. _(Superseded 2026-12-16: the re-slice below moved 29-3/29-5/29-6 to Epic 31 and Epic 29
closes on its shipped M1 — the "blocked on 34 → 31 → Q11" status is history.)_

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

## Re-slice to Epic 31 (recorded 2026-12-16)

Locked owner decision (2026-12-16): **29-3, 29-5 and 29-6 move to Epic 31, and Epic 29 closes on its
shipped M1.** The stories are owned by [epic-31.md](epic-31.md) from this date:

| Story                     | New owner | What travels with it                                                                                                             |
| ------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 29-3 scoring orchestrator | Epic 31   | sole server-side writer of `toneGatePassed`; guest token issuance-on-pass; the no-fallback scoring assertion (Epic AC2)          |
| 29-5 guest attempt budget | Epic 31   | guest cap inside 3+3; Epic AC3                                                                                                   |
| 29-6 gate wizard surface  | Epic 31   | `/learn/tone-gate`; the moved Epic 30 Story 30.7 link clauses (link-only edit to the shipped Epic 30 router, no guard); Epic AC4 |

The BR and implementation story documents remain in the Epic 29 pack
(`docs/business-requirements/epic-29-shared-pinyin-tone-gate/`, `docs/issue-implementation/epic-29-shared-pinyin-tone-gate/`)
until Epic 31's BR pack is authored; Epic 31's file is the owning record. The shipped-M1 stories
(29-0, 29-1, 29-2, 29-4) stay with Epic 29; no Epic 29 story is reopened.

### Premise correction — the self-check path (recorded 2026-12-16, S-08)

Story 29-5's "self-check fallback" is **guidance, never a pass**. It makes no scoring call, **never
sets `toneGatePassed`, issues no token and opens no track queue**; the gate's only pass still derives
from scored audio. A guest's scored attempts resume after the daily demo quota resets, and the guest
may retake the scored gate after the reset — the self-check never closes the route permanently. This
supersedes the earlier reading that the 4th attempt could bypass scoring: BM-3's rule stands ("a gate
that measures nothing is worse than no gate").

### Decision record — error-code rename (recorded 2026-12-16, F-08)

The research pack's `403 TONE_GATE_LOCKED` on all of `/v1/study/*` was narrowed to track-specific
study queues before adoption and shipped as error code **`TONE_GATE_REQUIRED`** (Story 29-4,
`RequireToneGateGuard`, `TONE_GATE_REQUIRED` in the error contract). The pack code `TONE_GATE_LOCKED`
is not used anywhere in the tree; this is the rename record.

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
