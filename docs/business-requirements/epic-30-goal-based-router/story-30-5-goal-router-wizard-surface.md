---
purpose: "Story 30.5 — the goal-router wizard surface at /learn/goal-router: wizard/focus, Step N of 4, three questions, not-sure option, certification-gated syllabus field, preview/confirm; 18-component approved pool (12 rendered), shared-component stories only"
status: in-progress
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
in-repo `FoundationsPage` already uses at `/learn/foundations` (`.github/page-inventory.json` now
has **2** wizard entries: `/learn/foundations` and `/learn/goal-router`). The **Phase 2 design gate
was owner-approved 2026-12-15** (component set, pinned copy, state matrix, a11y rules and
per-step wireframes — recorded in the design spec's design-gate section). The owner decisions are
APPROVED (2026-12-15) — route `/learn/goal-router` and a deferred separate settings card (Q7); M1
unblocked for implementation (Q8).

The design-gate component pool is 18 registry components (all present in
`.github/component-registry.json`, 46 components measured 2026-12-15): `PageShell`, `PageHeader`,
`PageStack`, `ProgressBar`, `Box`, `RadioGroup`, `Card`, `Badge`, `Chip`, `Button`, `TextLink`,
`Icon`, `Spinner`, `LoadingScreen`, `ErrorScreen`, `EmptyState`, `GuestUpsell`, `Tabs`. M1 renders
12 of them (`PageShell`, `PageStack`, `ProgressBar`, `PageHeader`, `Box`, `RadioGroup`, `Badge`,
`Button`, `TextLink`, `Icon`, `EmptyState`, `GuestUpsell`); the step-4 summary and handoff cards use
`Box variant="card"` because spine `Card` has no children slot. Step position is `ProgressBar` +
step-position text (`PageHeader` eyebrow "Step N of 4" + live region) per the wizard archetype §13 —
no spine `Stepper` (not re-exported by the shared barrel and not in the registry), no local component
registration, no new loop-preview component. Shared-component stories only (no page/feature story);
the surface state matrix is covered by RTL integration + a11y tests. The preview step is wired to the
provider seam (`useLoopPreviews`, M1 null) and renders an honest `EmptyState` — never a fabricated
sample. The surface is M1-delivered (in-progress; AC9 M2 unticked); the real preview sample (30.6)
and the post-gate link (30.7) are M2.

## Acceptance Criteria

- [x] Route `/learn/goal-router` added to `apps/frontend/src/shared/constants/paths.ts` and the
      router, with a `.github/page-inventory.json` entry (`archetype: wizard`, `mode: focus`,
      `measure: wizard`, `gutter: default`, `header: PageHeader`, `status: conforms`), when it lands.
      _Verify: `npm run check:page-inventory`; route test._ **2026-12-15:** verified —
      `learn_goal_router` (`paths.ts:32,56`), `LearnRoutes.tsx` `goal-router` route (`:54`) →
      `GoalRouterPage`, page-inventory entry (`/learn/goal-router`, `GoalRouterPage`, `wizard`/
      `focus`, `conforms`); `check:page-inventory` PASS (21 entries, 19 conforms, 2 existing
      diverges); route test `LearnRoutes.goalRouter.test.tsx` passed. **Fix pass (`b00fa4d5`,
      2026-12-15):** `GuestUpsell` forwards optional router `state` (registry description updated)
      and the goal-router register CTA passes `{ from: "/learn/goal-router" }`;
      `RegisterPage.test.tsx` covers the goal-router return path.
- [x] The surface implements `wizard` archetype, `focus` mode, `wizard` measure (720px) with four
      steps (`Step N of 4`): objective + conditional syllabus field; timeline (+ hours hint);
      handwriting tolerance; preview + confirm/result. _Verify: RTL integration test._ **2026-12-15:**
      verified — `GoalRouterWizard` + `GoalRouterQuestionStep` + `GoalRouterPreviewStep` +
      `GoalRouterCommitArea`; `GoalRouterWizard.integration.test.tsx` passed.
- [x] The "not sure — start with Standard HSK (changeable later)" option is first-class on step 1
      and the confirm copy states it is changeable later. _Verify: rendered copy + RTL._ **2026-12-15:**
      verified — pinned `not_sure` option label + `NOT_SURE_COPY` / `CHANGEABLE_LATER_COPY`; RTL
      tests cover the not-sure path on step 4.
- [x] The syllabus field renders only when `objective = certification`, offers only `"2025"` (HSK
      3.0) — Q3 approved 2026-12-15, option (a); never an unmodelled "HSK 2.0" choice — and is
      absent/null otherwise. _Verify: RTL test._ **2026-12-15:** verified — conditional
      `CERTIFICATION_SYLLABUS_LINE`; RTL test "shows the syllabus line only for certification and
      never offers HSK 2.0"; passed.
- [x] Only confirmed registry components are used (the 18 in the design spec); step position is
      `ProgressBar` + step-position text (`PageHeader` eyebrow "Step N of 4" + live region); no spine
      `Stepper`; no new/unregistered component; shared-component stories only (no page/feature
      story). _Verify: component review against `.github/component-registry.json` +
      `npm run check:registry-stories`._ **2026-12-15:** verified — 12 of the 18-component approved
      pool are rendered (`PageShell`, `PageStack`, `ProgressBar`, `PageHeader`, `Box`,
      `RadioGroup`, `Badge`, `Button`, `TextLink`, `Icon`, `EmptyState`, `GuestUpsell`); no new
      component/spine change/registry addition; `check:registry-stories` PASS (39 shared components);
      no page/feature story.
- [x] The preview step uses only the provider seam and renders an honest `EmptyState` when no
      provider returns content; never a fabricated sample; no write occurs from preview. _Verify:
      RTL test — no decision POST/storage write on preview/back paths._ **2026-12-15:** verified —
      `useLoopPreviews` (M1) returns both previews as `null` with no network call;
      `GoalRouterPreviewStep` renders the honest `EmptyState`; RTL test asserts no decision POST and
      no storage write on preview/back paths.
- [x] The confirm CTA calls the decision endpoint once (double-submit guarded, `submitting` state)
      and only the server response resolves the track; errors show `ErrorScreen`/inline error +
      retry and never advance. _Verify: RTL test + API mock._ **2026-12-15:** verified — `useGoalRouter`
      `submittingRef` double-submit guard + inline `Box variant="error"` (`role="alert"`) + retry;
      RTL tests cover 400/500 failure + retry, single POST, guest local error + retry, handoff
      failure/retry; server response renders the confirmation and moves focus to it. **Fix pass
      (`b00fa4d5`, `f5582d20`, 2026-12-15):** edited answers suppress the handoff and commit as a
      normal registered write, clearing `pinyinpal.goalRouter.v1` after any successful server write;
      `useGoalRouter.test.tsx` and `useLoopPreviews.test.ts` added; wizard integration covers the
      register return path, immediate handoff offer and edited-draft commit; feature barrel trimmed
      to the consumer-facing surface.
- [x] A11y (WCAG 2.2 AA): live-region step announcement, focus moves to the new step heading,
      position stated in text, colour never the sole signal, keyboard operable, 320px reflow, touch
      targets sized. _Verify: RTL a11y checks + review._ **2026-12-15:** verified — live region
      (`role="status"` + `aria-atomic`), feature focus anchor on step change, `Step N of 4`
      eyebrow/text; RTL checks pass; `pages.a11y.test.tsx` auto-includes the route from the page
      inventory and passed in the full frontend suite; `design:lint` passed (0 findings),
      `design-audit:foundation` PASS, `design-audit` identical to pre-change baseline (0 new).
      Browser screenshot capture of the running app remains for the Story 30.8 verification
      artifact.
- [ ] M2 additions wired when unblocked: real preview content (30.6) and the `/learn/tone-gate` link
      (30.7); the router itself is not guarded. _Verify: follow-up stories._ **2026-12-15
      (partial):** no router guard and no `/learn/tone-gate` link landed in M1 (route renders for
      guests regardless of `toneGatePassed`; RTL test passes); the real preview (30.6) and gate link
      (30.7) remain M2 and unticked.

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
6. **Handoff honesty (2026-12-15 fix `b00fa4d5`).** The authenticated handoff is offered only while
   the draft matches the device-local guest choice; edited answers are a normal registered write;
   the device-local key is cleared after any successful server write; the register CTA returns to
   `/learn/goal-router` (`GuestUpsell` forwards optional router `state`).
7. **Gated.** M1 (this story) is unblocked for implementation (Q8 approved 2026-12-15); the real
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

- **Status**: in-progress — M1 wizard surface landed at `/learn/goal-router` 2026-12-15
  (`1c384706`); handoff/return-path fixes and hook tests 2026-12-15 (`b00fa4d5`, `f5582d20`); design
  gate owner-approved 2026-12-15; AC1–AC8 verified by code/tests (targeted 8 files / 53 tests;
  frontend full suite 169 files / 1274 tests passed; page-inventory/registry-stories/design checks
  pass); AC9 (M2 preview content + gate link) remains unticked; design-gate post-implementation
  browser capture of `/learn/goal-router` remains pending for Story 30.8;
  `apps/frontend/src/features/goal-router/docs/design.md` does not exist. M1 dependencies verified:
  30-2…30-4 `completed` and DB-verified on the Neon dev branch 2026-12-15; 30-5 stays `in-progress`
  for AC9 (M2) and the browser capture
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: 1c384706 — `feat(story-30-5): add goal-router wizard surface`
  (fixes: `b00fa4d5` — `fix(story-30-4): gate handoff on draft and keep auth return path`;
  `f5582d20` — `fix(story-30-5): trim goal-router barrel and cover fixes with tests`)
