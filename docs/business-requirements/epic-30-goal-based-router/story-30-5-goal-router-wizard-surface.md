---
purpose: "Story 30.5 — the goal-router wizard surface at /learn/goal-router: wizard/focus, Step N of 4, three questions, not-sure option, certification-gated syllabus field, preview/confirm; 18 registry components, shared-component stories only"
status: planned
last-verified: 2026-12-15
type: story
---

# Story 30.5: Goal-Router Wizard Surface

**Last Updated:** December 15, 2026

## Description

**As a** learner,
**I want** a four-step wizard (`Step N of 4`) with three questions, an explicit "not sure" option, a
certification-gated syllabus field and a confirm step,
**So that** I choose a track honestly.

## Business Value

The epic's UI scope is a wizard archetype. The design brief
([design-spec.md](../../issue-implementation/epic-30-goal-based-router/design-spec.md)) sets
`archetype: wizard`, `mode: focus`, `measure: wizard` (720px) — the same archetype/measure the
in-repo `FoundationsPage` already uses at `/learn/foundations` (the only wizard entry in
`.github/page-inventory.json`). The design is resolved in the brief; the Phase 2 design gate has not
run, and the owner decisions are APPROVED (2026-12-15) — route `/learn/goal-router` and a deferred
separate settings card (Q7); M1 unblocked for implementation (Q8).

The surface composes 18 registry components (all present in `.github/component-registry.json`, 46
components measured 2026-12-15): `PageShell`, `PageHeader`, `PageStack`, `ProgressBar`, `Box`,
`RadioGroup`, `Card`, `Badge`, `Chip`, `Button`, `TextLink`, `Icon`, `Spinner`, `LoadingScreen`,
`ErrorScreen`, `EmptyState`, `GuestUpsell`, `Tabs`. Step position is `ProgressBar` + step-position
text (`PageHeader` eyebrow "Step N of 4" + live region) per the wizard archetype §13 — no spine
`Stepper` (not re-exported by the shared barrel and not in the registry), no local component
registration, no new loop-preview component. Shared-component stories only (no page/feature story);
the surface state matrix is covered by RTL integration + a11y tests. The preview step is wired to the
provider seam and renders an honest `EmptyState` when no provider exists — never a fabricated sample.
The surface is M1-green for questions/confirm/commit; the real preview sample (30.6) and the post-gate
link (30.7) are M2.

## Acceptance Criteria

- [ ] Route `/learn/goal-router` added to `apps/frontend/src/shared/constants/paths.ts` and the
      router, with a `.github/page-inventory.json` entry (`archetype: wizard`, `mode: focus`,
      `measure: wizard`, `gutter: default`, `header: PageHeader`, `status: conforms`), when it lands.
      _Verify: `npm run check:page-inventory`; route test._
- [ ] The surface implements `wizard` archetype, `focus` mode, `wizard` measure (720px) with four
      steps (`Step N of 4`): objective + conditional syllabus field; timeline (+ hours hint);
      handwriting tolerance; preview + confirm/result. _Verify: RTL integration test._
- [ ] The "not sure — start with Standard HSK (changeable later)" option is first-class on step 1
      and the confirm copy states it is changeable later. _Verify: rendered copy + RTL._
- [ ] The syllabus field renders only when `objective = certification`, offers only `"2025"` (HSK
      3.0) — Q3 approved 2026-12-15, option (a); never an unmodelled "HSK 2.0" choice — and is
      absent/null otherwise. _Verify: RTL test._
- [ ] Only confirmed registry components are used (the 18 in the design spec); step position is
      `ProgressBar` + step-position text (`PageHeader` eyebrow "Step N of 4" + live region); no spine
      `Stepper`; no new/unregistered component; shared-component stories only (no page/feature
      story). _Verify: component review against `.github/component-registry.json` +
      `npm run check:registry-stories`._
- [ ] The preview step uses only the provider seam and renders an honest `EmptyState` when no
      provider returns content; never a fabricated sample; no write occurs from preview. _Verify:
      RTL test — no decision POST/storage write on preview/back paths._
- [ ] The confirm CTA calls the decision endpoint once (double-submit guarded, `submitting` state)
      and only the server response resolves the track; errors show `ErrorScreen`/inline error +
      retry and never advance. _Verify: RTL test + API mock._
- [ ] A11y (WCAG 2.2 AA): live-region step announcement, focus moves to the new step heading,
      position stated in text, colour never the sole signal, keyboard operable, 320px reflow, touch
      targets sized. _Verify: RTL a11y checks + review._
- [ ] M2 additions wired when unblocked: real preview content (30.6) and the `/learn/tone-gate` link
      (30.7); the router itself is not guarded. _Verify: follow-up stories._

## Business Rules

1. **The client never grants a track.** The server recomputes and the server response is
   authoritative; the shared matrix is used for display/prefill only.
2. **One question per step, one primary CTA per step, Back is secondary.**
3. **No invented components.** Only registry components; no spine `Stepper`; no local component
   registration; shared-component stories only (no page/feature story). Any external pattern needs
   the External Borrowing Protocol.
4. **Preview never commits.** Read-only GET only; only the confirm CTA writes.
5. **Ownership:** Epic 30 owns the goal router at `/learn/goal-router`; Epic 29 owns the gate surface
   at `/learn/tone-gate` (linked, not guarded); Epics 35/38 own the loop preview content.
6. **Gated.** M1 (this story) is unblocked for implementation (Q8 approved 2026-12-15); the real
   preview sample is blocked on Epics 35/38 (30.6); the post-gate link is blocked on Story 29-6
   (30.7, with 29-3/29-5 → 34 → 31 → Q11).

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.1: Decision Matrix, Shared Constants and Types** _(link to [`story-30-1-decision-matrix-shared-constants-and-types.md`](story-30-1-decision-matrix-shared-constants-and-types.md))_ (Predecessor — display/prefill constants)
- **Story 30.3: Goal-Router Backend API** _(link to [`story-30-3-goal-router-backend-api.md`](story-30-3-goal-router-backend-api.md))_ (Predecessor — the confirm CTA's endpoint)
- **Story 30.4: Guest and Session-Boundary Semantics** _(link to [`story-30-4-guest-and-session-boundary-semantics.md`](story-30-4-guest-and-session-boundary-semantics.md))_ (Predecessor — guest commit UI)
- **Story 30.6: Preview-Both-Loops Provider Seam and Real Sample** _(link to [`story-30-6-preview-both-loops-provider-seam.md`](story-30-6-preview-both-loops-provider-seam.md))_ (Successor — real preview content)
- **Story 30.7: Post-Gate Flow Wiring** _(link to [`story-30-7-post-gate-flow-wiring.md`](story-30-7-post-gate-flow-wiring.md))_ (Successor — the `/learn/tone-gate` link)
- **Implementation 30.5** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-5-goal-router-wizard-surface.md`](../../issue-implementation/epic-30-goal-based-router/story-30-5-goal-router-wizard-surface.md))_ (Mirrored implementation record)
- **Story 29.6: Gate Wizard Surface** _(link to [`../epic-29-shared-pinyin-tone-gate/story-29-6-wizard-surface.md`](../epic-29-shared-pinyin-tone-gate/story-29-6-wizard-surface.md))_ (Related — the sibling wizard at `/learn/tone-gate`)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
