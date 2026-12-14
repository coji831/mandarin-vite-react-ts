---
purpose: "Story 29.6 — Storybook-first gate wizard surface (wizard archetype, one task per step, resumable) with reference steps, 20 drills, guidance and self-check states"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 29.6: Storybook-First Gate Wizard Surface

**Last Updated:** December 14, 2026

## Description

**As a** learner,
**I want** a resumable wizard with one task per step — initials and finals reference, four tones plus
neutral, 20 tone-pair drills — and a clear result with guidance,
**So that** I can complete the gate in short steps and understand what to review.

## Business Value

The epic's UI scope is `UI: wizard archetype (one task per step, resumable)`. The design brief
([design-spec.md](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md)) sets
`archetype: wizard`, `mode: focus`, `measure: wizard` — the same archetype/measure the in-repo
`FoundationsPage` already uses at `/learn/foundations` in `.github/page-inventory.json`.

The component list was confirmed against the tree on 2026-12-14: spine-react 0.10.0 ships `Stepper`
(`spine://components/Stepper`) but does not re-export it through
`apps/frontend/src/shared/components/index.tsx`; it does **not** ship `AudioTransport`, `Waveform` or
`ToneContour`. Local `ToneContourCard`, `TonePairDrills` (under
`apps/frontend/src/features/foundations/components/tones/`) and `BlueprintStepper` (under
`.../blueprint/`) exist but are not in `.github/component-registry.json`. The drill step therefore
reuses Epic 31's recording/pitch-overlay UI; no component is invented.

## Acceptance Criteria

- [ ] The gate surface implements archetype `wizard`, mode `focus`, measure `wizard`, one task per
      step, one primary CTA, resumable, Storybook-first (stories cover the states declared in the design
      spec). _Verify: Storybook build + the repo's registry/page-inventory checks when the route lands._
- [ ] Steps: (1) initials and finals reference, (2) four tones plus neutral reference, (3) 20 tone-pair
      drills (reusing Epic 31's recording/pitch-overlay UI on the drill step), (4) result/guidance:
      pass → unlocked; below threshold → retry with guidance naming the failing tone pairs; 4th guest
      attempt → self-check fallback. _Verify: story per state; rendered copy._
- [ ] Only confirmed components are used: registry/spine components plus spine `Stepper` (barrel
      re-export and `Stepper` vs wizard-YAML `stepper: ProgressBar` are designer decisions, TBD). No
      invented `AudioTransport`, `Waveform` or `ToneContour`; local `ToneContourCard`, `TonePairDrills`
      and `BlueprintStepper` are not named unless registered or composed from shared primitives (TBD).
      _Verify: component composition against the design spec and `.github/component-registry.json`._
- [ ] Route registration and a `.github/page-inventory.json` entry (`archetype: wizard`, `mode: focus`,
      `measure: wizard`) land with the route. The route path and position (own route vs inside Epic
      30's wizard) is an owner decision (TBD); no path constant is invented in this doc. _Verify:
      `apps/frontend/src/shared/constants/paths.ts` at implementation; `npm run check:page-inventory`._
- [ ] A11y: step change announced (live region), focus moves to the step heading, position stated in
      text not only a bar, colour never the sole signal, 320px reflow, touch targets sized. _Verify:
      Storybook a11y checks + review._
- [ ] No scoring or pass logic in the client; the surface renders server state only. _Verify: code
      review — no client-side `toneGatePassed` computation._

## Business Rules

1. **The client never computes `toneGatePassed`.** Server state only.
2. **One task per step, one primary CTA, resumable.**
3. **No invented components.** `AudioTransport`, `Waveform`, `ToneContour` are absent from spine-react
   0.10.0; the drill step reuses Epic 31's UI. Any external pattern needs the External Borrowing
   Protocol.
4. **Ownership:** Epic 29 owns the gate surface; Epic 30 owns the goal router; Epic 31 owns the
   recording/pitch-overlay UI.
5. **Blocked after M1** (the surface needs the orchestrator, guard and guest budget behind it).

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.1: 20-Item Minimal-Pair Drill Dataset** _(link to [`story-29-1-minimal-pair-dataset.md`](story-29-1-minimal-pair-dataset.md))_ (Predecessor — the 20 drills)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Predecessor — the guidance payload)
- **Story 29.5: Guest Attempt Budget — 3 Scored Attempts, 4th → Self-Check Fallback** _(link to [`story-29-5-guest-attempt-budget.md`](story-29-5-guest-attempt-budget.md))_ (Predecessor — self-check state)
- **Epic 30: Goal-Based Router** _(link to [`../../planning/epics/epic-30.md`](../../planning/epics/epic-30.md))_ (Related — owns the router wizard)
- **Epic 31: ASR Pronunciation & Tone Feedback** _(link to [`../../planning/epics/epic-31.md`](../../planning/epics/epic-31.md))_ (Dependency — recording/pitch-overlay UI)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
