---
purpose: "Story 29.6 — gate wizard surface (wizard archetype, one task per step, resumable) with reference steps, 20 drills, guidance and self-check states; shared-component stories only"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 29.6: Gate Wizard Surface

**Last Updated:** December 15, 2026

> **Premise correction (recorded 2026-12-16, F-14).** The self-check state is guidance, never a pass;
> the guest **may retake the scored gate after the daily quota resets** and the self-check never
> closes the route permanently. The drill step shows the evaluating spinner state and the retry
> fallback on > 1.5 s / 504 (`SPEECH_API_LATENCY_EXCEEDED`; F-03/UI-FIX-07) and stores no raw audio
> (F-02). **Re-sliced 2026-12-16:** story 29-6 is owned by Epic 31 (see
> [epic-31.md](../../planning/epics/epic-31.md)).

## Description

**As a** learner,
**I want** a resumable wizard with one task per step — initials and finals reference, four tones plus
neutral, 20 tone-pair drills — and a clear result with guidance,
**So that** I can complete the gate in short steps and understand what to review.

## Business Value

The epic's UI scope is `UI: wizard archetype (one task per step, resumable)`. The design brief
([design-spec.md](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md)) sets
`archetype: wizard`, `mode: focus`, `measure: wizard` — the same archetype/measure the in-repo
`FoundationsPage` already uses at `/learn/foundations` in `.github/page-inventory.json`. The Phase 2
design gate was owner-approved 2026-12-14: the gate lives at its own route `/learn/tone-gate` (Epic 30
links to it) and composes 14 registry components.

The Phase 2 design gate resolves the component questions: step position uses `ProgressBar` +
step-position text (`PageHeader` eyebrow "Step N of 4" + live region) per the wizard YAML §13 — no
spine `Stepper` adoption or re-export; no local component registration (`ToneContourCard`,
`TonePairDrills`, `BlueprintStepper` are not in `.github/component-registry.json` and are not used);
shared-component stories only (no page/feature story; the 12 surface states are covered by RTL
integration + a11y tests); Epic 31's recording/pitch-overlay UI is composed via a provider slot; no
component is invented; `provenance: none`.

**Cross-reference — moved from Epic 30 Story 30.7 (recorded 2026-12-15).** Epic 30 closed its M1
scope and moved Story 30.7 (post-gate flow wiring) to Epic 29. When the gate surface lands, the gate
surface links to `/learn/goal-router` when `track` is null, and the router links back to
`/learn/tone-gate` when the gate is unpassed (Epic 30's router is not guarded — owner-approved Q10
option C1, 2026-12-15: UX sequencing only). Story 29.6 stays `planned`; no 29.6 AC is ticked.

## Acceptance Criteria

- [ ] The gate surface implements archetype `wizard`, mode `focus`, measure `wizard`, one task per
      step, one primary CTA, resumable; component stories cover the registry closed state sets, and the
      gate surface states are covered by RTL integration + a11y tests (no page/feature story). _Verify:
      `npm run check:registry-stories` + RTL/a11y checks + the repo's registry/page-inventory checks
      when the route lands._
- [ ] Steps: (1) initials and finals reference, (2) four tones plus neutral reference, (3) 20 tone-pair
      drills (reusing Epic 31's recording/pitch-overlay UI via a provider slot on the drill step),
      (4) result/guidance: pass → unlocked; below threshold → retry with guidance naming the failing
      tone pairs; 4th guest attempt → self-check fallback. _Verify: rendered copy + RTL state tests._
- [ ] Only confirmed components are used: the 14 registry components with `ProgressBar` + step-position
      text (`PageHeader` eyebrow "Step N of 4" + live region) per the wizard YAML §13; no spine
      `Stepper` adoption or barrel re-export. No invented `AudioTransport`, `Waveform` or `ToneContour`;
      no local component registration (`ToneContourCard`, `TonePairDrills`, `BlueprintStepper` are not
      used); Epic 31's recording/pitch-overlay UI is composed via a provider slot. _Verify: component
      composition against the design spec and `.github/component-registry.json`._
- [ ] Route registration and a `.github/page-inventory.json` entry (`route: "/learn/tone-gate"`,
      `archetype: wizard`, `mode: focus`, `measure: wizard`) land with the route. Owner-approved
      2026-12-14: own route `/learn/tone-gate`; Epic 30 links to it. _Verify:
      `apps/frontend/src/shared/constants/paths.ts` at implementation; `npm run check:page-inventory`._
- [ ] A11y: step change announced (live region), focus moves to the step heading, position stated in
      text not only a bar, colour never the sole signal, 320px reflow, touch targets sized. _Verify:
      RTL integration + a11y checks + review._
- [ ] No scoring or pass logic in the client; the surface renders server state only. _Verify: code
      review — no client-side `toneGatePassed` computation._
- [ ] **Moved from Epic 30 Story 30.7 (recorded 2026-12-15):** when the gate is unpassed, the router
      surface (`/learn/goal-router`, Epic 30) links to `/learn/tone-gate`; this gate surface links to
      `/learn/goal-router` when `track` is null (gate pass CTA). _Verify: RTL navigation test._
- [ ] **Moved from Epic 30 Story 30.7 (recorded 2026-12-15):** gate pass state is read from the
      existing `GET /v1/tone-gate/status` (`toneGateStatus: "/v1/tone-gate/status"`,
      `ROUTE_PATTERNS:37`) when needed — no new route is invented. _Verify: service/hook test._
- [ ] **Moved from Epic 30 Story 30.7 (recorded 2026-12-15):** the router-side edit is noted — Epic 30's
      shipped router surface (`/learn/goal-router`, `GoalRouterWizard`/`GoalRouterPreviewStep`) is
      edited to add the `/learn/tone-gate` link when unpassed; no redirect loops and no automatic
      first-run redirect is added to login/register. _Verify: code review + router tests._
- [ ] **Moved from Epic 30 Story 30.7 (recorded 2026-12-15):** the router is NOT guarded
      (`RequireToneGateGuard` stays on Epics 35/38 study queues only; owner decision Q10 approved
      2026-12-15 — UX sequencing only). _Verify: route-matrix test / code review._

## Business Rules

1. **The client never computes `toneGatePassed`.** Server state only.
2. **One task per step, one primary CTA, resumable.**
3. **No invented components.** `AudioTransport`, `Waveform`, `ToneContour` are absent from spine-react
   0.10.0; the drill step reuses Epic 31's UI via a provider slot. No spine `Stepper`; `ProgressBar` +
   step-position text; no local component registration; shared-component stories only (no page/feature
   story). Any external pattern needs the External Borrowing Protocol.
4. **Ownership:** Epic 29 owns the gate surface at `/learn/tone-gate`; Epic 30 owns the goal router
   (links to the gate); Epic 31 owns the recording/pitch-overlay UI.
5. **Blocked after M1** (the surface needs the orchestrator, guard and guest budget behind it, and
   Epic 31's registered recording/pitch-overlay component before step 3 can be built).
   _(Receiving obligation recorded 2026-12-15 in `epic-31.md` `## Incoming from Epic 29 (recorded
2026-12-15)`: measured against spine-react 0.10.0, `AudioTransport`/`Waveform`/`ToneContour` are
   not shipped/exported and local `ToneContourCard` is not registered; Epic 31 must land a registered
   recording/pitch-overlay component for Story 29-6's provider slot.)_

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.1: 20-Item Minimal-Pair Drill Dataset** _(link to [`story-29-1-minimal-pair-dataset.md`](story-29-1-minimal-pair-dataset.md))_ (Predecessor — the 20 drills)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Predecessor — the guidance payload)
- **Story 29.5: Guest Attempt Budget — 3 Scored Attempts, 4th → Self-Check Fallback** _(link to [`story-29-5-guest-attempt-budget.md`](story-29-5-guest-attempt-budget.md))_ (Predecessor — self-check state)
- **Epic 30: Goal-Based Router** _(link to [`../../planning/epics/epic-30.md`](../../planning/epics/epic-30.md))_ (Related — owns the router wizard)
- **Epic 31: ASR Pronunciation & Tone Feedback** _(link to [`../../planning/epics/epic-31.md`](../../planning/epics/epic-31.md))_ (Dependency — recording/pitch-overlay UI)

## Implementation Status

- **Status**: planned
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: no commit on this branch
