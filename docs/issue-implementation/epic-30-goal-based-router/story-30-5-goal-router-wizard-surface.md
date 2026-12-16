---
purpose: "Implementation spec for story 30.5 — the goal-router wizard surface at /learn/goal-router (wizard/focus, Step N of 4, 18-component approved pool with 12 rendered, ProgressBar + step text, shared-component stories only, preview seam with honest EmptyState); M1 completed 2026-12-15 after the AC9 re-slice (M2 additions owned by 30.6/30.7)"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 30-5: Goal-Router Wizard Surface

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-5-goal-router-wizard-surface.md`](../../business-requirements/epic-30-goal-based-router/story-30-5-goal-router-wizard-surface.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — M1 wizard surface landed at `/learn/goal-router` 2026-12-15
> (`1c384706`); handoff/return-path fixes and hook tests 2026-12-15 (`b00fa4d5`, `f5582d20`);
> design gate owner-approved 2026-12-15; AC1–AC8 verified by code/tests (targeted 8 files / 53
> tests; frontend full suite 169 files / 1274 tests); **re-slice 2026-12-15:** AC9 refined to its
> M1-scope guarantee (the router is not guarded; no `/learn/tone-gate` link in M1) and verified —
> AC1–AC9 verified; the M2 additions (real preview content 30.6 + `/learn/tone-gate` link 30.7)
> are owned by the successor stories; design-gate post-implementation browser capture pending
> Story 30.8; `apps/frontend/src/features/goal-router/docs/design.md` does not exist

## Technical Scope

Build the goal-router surface at route `/learn/goal-router` (owner-approved Q7, 2026-12-15) as a
`wizard` archetype, `focus` mode, `wizard` measure (720px) surface with four steps
(`Step N of 4`): objective + conditional syllabus field; timeline (+ hours hint); handwriting
tolerance; preview + confirm/result. Shared-component stories are the contract for the registry
closed state sets; the surface states are covered by RTL integration + a11y tests (no page/feature
story). Components come from the 18 confirmed registry components in
[design-spec.md](design-spec.md); step position uses `ProgressBar` + step-position text (`PageHeader`
eyebrow "Step N of 4" + live region), not spine `Stepper`; no local component registration; the
preview step is wired to the provider seam (`useLoopPreviews`, M1 returns null) and renders an
honest `EmptyState`; no component is invented. The Phase 2 design gate was owner-approved 2026-12-15
(see design-spec.md's "Phase 2 design gate — component set and states").

Measured 2026-12-15 (after landing): `.github/component-registry.json` has 46 components (39 shared

- 7 feature; all 18 named in the design gate exist); spine-react 0.10.0 ships `Stepper`
  (`index.d.ts:1171`) but `apps/frontend/src/shared/components/index.tsx` does not re-export it and it
  is not in the registry; `.github/page-inventory.json` has **21** entries (19 conforms, 2 existing
  diverges) with **2** wizard entries (`/learn/foundations` and `/learn/goal-router`);
  `apps/frontend/src/shared/constants/paths.ts` has `learn_goal_router` (`:32,56`);
  `apps/frontend/src/features/` has **16** features including `goal-router`.
  `apps/frontend/src/features/goal-router/docs/design.md` **does not exist** (verified 2026-12-15 —
  no `docs/` folder in the feature; the design record is the Epic 30 design spec).

**Files:**

- `apps/frontend/src/features/goal-router/components/GoalRouterWizard.tsx` — **NEW**: wizard shell
  (`PageShell archetype="wizard"`, `PageStack`, live region, `ProgressBar`, `PageHeader`, step body,
  controls)
- `apps/frontend/src/features/goal-router/components/GoalRouterQuestionStep.tsx` — **NEW**:
  steps 1–3 (`Box variant="dark"`, `RadioGroup`, certification-gated syllabus line, hours helper)
- `apps/frontend/src/features/goal-router/components/GoalRouterPreviewStep.tsx` — **NEW**: step 4
  display-only summary (`Box variant="card"`) + read-only preview panel / honest `EmptyState`
- `apps/frontend/src/features/goal-router/components/GoalRouterCommitArea.tsx` — **NEW**: commit CTA,
  inline error + retry (`role="alert"`), guest saved + `GuestUpsell`, authenticated handoff,
  registered success confirmation; fix `b00fa4d5` gates the handoff on `handoffChoice` and passes
  `state={{ from: learn_goal_router }}` to `GuestUpsell`
- `apps/frontend/src/features/goal-router/components/index.ts` — **NEW**: component barrel
- `apps/frontend/src/features/goal-router/constants/steps.ts` — **NEW**: step copy/options/helper
  text/CTA labels; `constants/index.ts` — update: re-export
- `apps/frontend/src/features/goal-router/hooks/useGoalRouter.ts` — **NEW**: four-step state machine,
  display decision, registered submit/guest commit/handoff/retry, focus management, prefill; fix
  `b00fa4d5` gates handoff on `draftMatchesChoice`, clears `pinyinpal.goalRouter.v1` after any
  successful server write, and opens on step 4 when an authenticated visitor returns with a
  matching local choice
- `apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts` — **NEW**: M1 preview seam
  (both previews `null`, no network call); `hooks/index.ts`
- `apps/frontend/src/features/goal-router/index.ts` — **update**: feature barrel trimmed in fix
  `f5582d20` to `GoalRouterWizard`, the storage helpers (`GOAL_ROUTER_STORAGE_KEY`,
  `readGuestGoalChoice`, `saveGuestGoalChoice`), guest/handoff copy constants and
  `studyHoursHelperText` (consumer-facing surface actually used by the page and tests)
- `apps/frontend/src/shared/components/GuestUpsell/GuestUpsell.tsx` — update (fix `b00fa4d5`):
  optional router `state` forwarded to `navigate(to, { state })`; `.github/component-registry.json`
  description updated
- `apps/frontend/src/pages/learn/goal-router/GoalRouterPage.tsx` — **NEW**: thin route container
  (no guard)
- `apps/frontend/src/router/LearnRoutes.tsx` — update: route `goal-router` → `GoalRouterPage` (`:54`)
- `apps/frontend/src/shared/constants/paths.ts` — update: `learn_goal_router = learn_page + "/goal-router"` (`:32`, exported `:56`); `shared/constants/index.ts` — update export
- `apps/frontend/src/shared/constants/pageChrome.ts` — update: `ROUTE_ARCHETYPES` exact wizard entry
  for `/learn/goal-router`
- `.github/page-inventory.json` — update: `/learn/goal-router` entry (`GoalRouterPage`, `wizard`,
  `focus`, `rail: collapsed`, `topbar: recessed`, `PageShell`/`wizard`/`default`/`PageHeader`,
  `conforms`)
- `apps/frontend/src/features/goal-router/components/__tests__/GoalRouterWizard.integration.test.tsx`
  — **NEW**: RTL integration tests over all steps/states; fixes `b00fa4d5`/`f5582d20` add register
  return path, immediate handoff offer and edited-draft commit coverage
- `apps/frontend/src/features/goal-router/hooks/__tests__/useGoalRouter.test.tsx` — **NEW** (fix
  `f5582d20`): edited-draft branch and handoff retry target
- `apps/frontend/src/features/goal-router/hooks/__tests__/useLoopPreviews.test.ts` — **NEW** (fix
  `f5582d20`): both previews `null` with no network call
- `apps/frontend/src/shared/components/GuestUpsell/__tests__/GuestUpsell.test.tsx` — update: router
  `state` forwarding
- `apps/frontend/src/pages/__tests__/RegisterPage.test.tsx` — update: return to
  `/learn/goal-router` for `from: /learn/goal-router`
- `apps/frontend/src/router/__tests__/LearnRoutes.goalRouter.test.tsx` — **NEW**: route test (guest

* registered, no guard)

- `apps/frontend/src/shared/constants/__tests__/pageChrome.test.ts` — update: goal-router resolves to
  `wizard` / `focus`
- `apps/frontend/src/__tests__/pages.a11y.test.tsx` — unchanged; auto-includes `/learn/goal-router`
  from the page inventory (axe, guest state)
- shared-component stories — **no change** (no new shared component; 39 shared pass
  `check:registry-stories`; no page/feature story)
- shared barrel `apps/frontend/src/shared/components/index.tsx` — **no change** (no spine `Stepper`
  re-export)

## Implementation Details

### Steps (as built)

| Step | Content                                                                                                                                                                                                                                                                                | Primary CTA                                     |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1    | Objective (`RadioGroup`: `certification` / `everyday` / `not_sure` — "Not sure — start with Standard HSK, changeable later") + conditional syllabus line (certification only; `Syllabus: HSK 3.0 (2025)`, never "HSK 2.0")                                                             | Continue                                        |
| 2    | Timeline (`RadioGroup`: `within_3m` / `3_to_6m` / `6_to_12m` / `open`) + resulting hours helper text (`About {7/5/3/2} hours of study a week.` linked via `aria-describedby`)                                                                                                          | Continue                                        |
| 3    | Handwriting tolerance (`RadioGroup`: `avoid` / `some` / `want`)                                                                                                                                                                                                                        | Continue                                        |
| 4    | Display-only result summary (`Box variant="card"`: track `Badge`, weekly target, syllabus if certification, not-sure copy, current track on re-run, "changeable later") + read-only preview panel (M1 `useLoopPreviews` → both `null` → honest `EmptyState`) + confirm/commit controls | Start Standard HSK / Start Fast Casual (commit) |

Back is `Button variant="ghost"`; the confirm CTA is the only commit; the preview step never POSTs.
Guests commit to `pinyinpal.goalRouter.v1` only and see `Saved on this device — sign in to save your
track` + `GuestUpsell` (register CTA passes `state={{ from: learn_goal_router }}`; the shared
component forwards optional router `state`); an authenticated visitor with a device-local choice
sees the handoff `Box variant="card"` + `Save my choice` — offered immediately on step 4 on return
when the draft matches the local choice, and only while the draft still matches it (an edited draft
commits as a normal registered write and clears the local key after success); registered success
replaces the CTA with a confirmation
`Box variant="pass"` (focus target, `Back to dashboard` link); failures show inline
`Box variant="error"` (`role="alert"`) + `Try again`.

### Component composition

Per [design-spec.md §5](design-spec.md) and the Phase 2 design gate (owner-approved 2026-12-15): the
approved pool is the 18 registry components; M1 renders 12 of them — `PageShell`, `PageStack`,
`ProgressBar`, `PageHeader`, `Box`, `RadioGroup`, `Badge`, `Button`, `TextLink`, `Icon`,
`EmptyState`, `GuestUpsell`. No spine `Stepper`; no local component registration; no new loop-preview
component (`BlueprintStepper`, `ToneContourCard`, `TonePairDrills` are not used).

**Design-gate implementation change:** the step-4 summary and the handoff card use
`Box variant="card"` instead of the registry `Card` primitive — spine `Card` has no children slot
(`CardProps` in `@coji831/spine-react` exposes `title`, `subtitle`, `supportingText`, `icon`,
`badge`, `isLocked`, `to`/destination only, no `children`), so it cannot host the pinned summary
lines plus the track `Badge`. `Box` is `variant="card"` in the approved 18-component pool; no new
component is introduced. `Card`, `Chip`, `Spinner`, `LoadingScreen`, `ErrorScreen` and `Tabs` are
not rendered in M1 (`ErrorScreen` remains reserved for a route-level fallback; `EmptyState` and
inline `Box variant="error"` are used on the surface).

### States, a11y, Storybook rule

- Surface states: `default`, `hover`, `focus-visible`, `active`, `selected`, `disabled`,
  `submitting`, `error`, `empty`, `edge` — covered by RTL integration + a11y tests
  (`GoalRouterWizard.integration.test.tsx`; `pages.a11y.test.tsx` auto-includes the route from the
  page inventory).
- A11y (WCAG 2.2 AA): live-region step announcement (`role="status" aria-live="polite"
aria-atomic="true"`); focus moves to the feature focus anchor on step change (never on mount);
  position stated in text (`PageHeader` eyebrow `Step N of 4` + live region); labels/legends on
  `RadioGroup`; colour never the sole signal; keyboard operable; 320px reflow; touch targets sized;
  one saturated primary fill per step.
- Storybook: shared-component stories only (no page/feature story; 39 shared components pass
  `check:registry-stories` unchanged). **Fix pass:** `GuestUpsell`'s registry description now notes
  the optional `to` and router location `state` override.
- No client-side authority: display/prefill from the shared matrix only; commit is server-validated.

## Architecture Integration

```
Router (/learn/goal-router) → GoalRouterPage → GoalRouterWizard (30.5) — wizard / focus / measure wizard (720px)
  ├─ reads shared goal-router constants (30.1) for labels/helper text/prefill only
  ├─ preview step → useLoopPreviews (M1 seam: both null, no network) — honest EmptyState
  ├─ confirm CTA → POST /v1/goal-router/decisions (30.3, ROUTE_PATTERNS.goalRouterDecisions)
  ├─ guest commit → localStorage `pinyinpal.goalRouter.v1` + GuestUpsell (30.4)
  ├─ registered read/prefill → usePhaseGate → GET /v1/progression/phase-gate (30.4)
  └─ gate link → /learn/tone-gate (30.7, M2; not rendered, no guard)
```

## Technical Challenges & Solutions

**Problem:** the design gate named the registry `Card` for the step-4 result summary and handoff
card, but spine `Card` is a fixed title/subtitle/supportingText tile with no `children` slot
(`@coji831/spine-react` `CardProps`) and cannot host the summary lines + track `Badge`.
**Solution:** the summary and handoff cards use `Box variant="card"` (already in the approved
18-component pool) with the pinned copy inside; no new component, no spine change, no local
registration. Recorded in the design spec's Phase 2 design gate section.

**Problem:** the surface state matrix has no page story (page/feature stories are retired) and needs
a hidden focus target that must not steal focus on mount. **Solution:**
`GoalRouterWizard.integration.test.tsx` covers steps 1–4, preview/back no-write paths, registered
commit/retry/changed:false, guest save/local failure, handoff failure/retry and the no-guard case;
a feature-owned `tabIndex={-1}` focus anchor moves focus only when `step` changes (guarded by a
ref so StrictMode's double effect run is safe); the confirmation container receives focus when the
CTA unmounts; `pages.a11y.test.tsx` renders the route from the page inventory under axe.

**Problem:** M1 has no preview provider, and a fabricated sample would violate AC3's honesty rule.
**Solution:** `useLoopPreviews` returns `{ isLoading: false, error: false, standardHsk: null,
fastCasual: null, retry: noop }` with no network call; `GoalRouterPreviewStep` detects both-null and
renders the `EmptyState` ("Preview of both loops arrives with the loops"); no `/v1/goal-router/preview`
endpoint exists (M2, Story 30.6).

**Problem:** the design gate's deliverable required a post-implementation browser capture of the
running app at `/learn/goal-router` (steps/states). **Solution (honest deferral):** this pass records
the implementation + test evidence; browser captures of the running surface remain for the Story
30.8 verification artifact (M2) — not claimed here. **Still pending after the fix pass (2026-12-15).**

**Problem (fix `b00fa4d5`):** an authenticated learner returning with a device-local choice had to
re-answer steps 1–3; editing answers still surfaced the stale handoff; a normal registered commit
left `pinyinpal.goalRouter.v1` behind; and `GuestUpsell` could not carry the register return path.
**Solution:** `useGoalRouter` initialises on step 4 (or moves there once auth resolves) when the
draft matches the local choice; `handoffChoice` is non-null only while authenticated, local choice
present and `draftMatchesChoice(draft, localChoice)`; `clearGuestGoalChoice()` runs after any
successful server write; `GuestUpsell` accepts optional `state` and `GoalRouterCommitArea` passes
`{ from: "/learn/goal-router" }`. Covered by `useGoalRouter.test.tsx`, the wizard integration tests,
`GuestUpsell.test.tsx` and `RegisterPage.test.tsx`.

**Problem (fix `f5582d20`):** the feature barrel re-exported internal step copy, prop/result types
and hooks, and the hook/preview seam lacked focused tests. **Solution:** the barrel now exports only
the consumer-facing surface (`GoalRouterWizard`, storage helpers, guest/handoff copy constants,
`studyHoursHelperText`); added `useGoalRouter.test.tsx` and `useLoopPreviews.test.ts` plus the
integration cases above.

**Problem (re-slice, 2026-12-15):** AC9 ("M2 additions wired when unblocked: real preview content
(30.6) and the `/learn/tone-gate` link (30.7)") bundled blocked M2 work into a story that cannot
complete it (blocked on Epics 35/38 and Story 29-6) even though those additions are already owned by
the successor stories — 30.6 AC3 (real preview sample of both loops from the providers; null provider
→ honest `EmptyState`) and 30.7 AC1/AC3 (router links to `/learn/tone-gate` when unpassed; no
guard). **Solution (owner direction, 2026-12-15):** the M2 additions stay in the stories that own
them; AC9 was refined to its verified M1-scope guarantee — the router is not guarded and no
`/learn/tone-gate` link is rendered in M1 — and ticked, and Story 30-5 is `completed`. Verified
against the tree: `LearnRoutes.goalRouter.test.tsx` renders the route for guest and registered with
no guard; the wizard RTL test "renders for a guest even when toneGatePassed and shows no tone-gate
link" passes; `features/goal-router/` renders no `/learn/tone-gate` link and `paths.ts` has no
`learn_tone_gate` constant. Planning lesson recorded: a story AC must not bundle blocked work
already owned by successor stories — move it to the owner story.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: the surface's commit target is implemented —
      `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, POST, `RequireAuthGuard`); the
      frontend route `/learn/goal-router` exists (`paths.ts:32`, `LearnRoutes.tsx:54`); no
      `/learn/tone-gate` route exists in `paths.ts` and no tone-gate link is rendered —
      re-verified 2026-12-15 after the AC9 re-slice (no `RequireToneGateGuard`, no redirect on
      `toneGatePassed`, no `/learn/tone-gate` link in `features/goal-router/`)
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules) and
      `apps/frontend/src/features/` (**16** features, including `goal-router`); the 12 rendered
      components exist in `.github/component-registry.json` (46 components; 39 shared pass)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — the
      surface renders server state from `POST /v1/goal-router/decisions` and the phase-gate GET;
      guests read/write `localStorage` only; no preview data source exists (honest `EmptyState`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Verification (2026-12-15):

| Check                                                              | Result                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend targeted tests (8 files)                                  | 8 files / 53 tests passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                                     |
| Frontend full suite (`npm test --workspace=@mandarin/frontend`)    | 169 files / 1274 tests passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                                 |
| RTL integration + a11y tests cover the surface state matrix        | pass — `GoalRouterWizard.integration.test.tsx` (steps 1–4, preview/no-write, commit/retry, guest/handoff, register return path, immediate handoff, edited-draft commit, no guard); `pages.a11y.test.tsx` auto-includes `/learn/goal-router`                                                                                         |
| Hook tests (`useGoalRouter.test.tsx`, `useLoopPreviews.test.ts`)   | pass — 2 hook tests (`useGoalRouter`) + 1 test (`useLoopPreviews`: both `null`, no network call)                                                                                                                                                                                                                                    |
| GuestUpsell / RegisterPage tests                                   | pass — state forwarding in `GuestUpsell.test.tsx`; RegisterPage returns to `/learn/goal-router` for `from`                                                                                                                                                                                                                          |
| `npm run check:page-inventory`                                     | PASS — 21 entries (19 conforms, 2 existing diverges: `/learn`, `/learn/basic`); `/learn/goal-router` conforms                                                                                                                                                                                                                       |
| `npm run check:registry-stories`                                   | PASS — 39 shared components (46 registry total); shared component `GuestUpsell` changed in `b00fa4d5` (optional `state` prop + registry description), no shared story file changed                                                                                                                                                  |
| Route test (`LearnRoutes.goalRouter.test.tsx`)                     | pass — route constant `/learn/goal-router`; renders for guest and registered; no guard/redirect                                                                                                                                                                                                                                     |
| AC9 M1 scope: no guard, no `/learn/tone-gate` link                 | pass (re-slice 2026-12-15) — `LearnRoutes.goalRouter.test.tsx` (guest + registered, no guard); wizard RTL test "renders for a guest even when toneGatePassed and shows no tone-gate link"; `features/goal-router/` renders no tone-gate link and `paths.ts` has no `learn_tone_gate`; M2 additions owned by 30.6 AC3 / 30.7 AC1+AC3 |
| Preview/back paths: no decision POST, no storage write             | pass — RTL test asserts zero POSTs and no local write                                                                                                                                                                                                                                                                               |
| Confirm CTA: one POST, double-submit guarded, errors never advance | pass — single POST; `submittingRef` guard; 400/500 → inline alert + `Try again` retry; guest local failure + handoff failure retry; focus moves to confirmation                                                                                                                                                                     |
| `npm run design:lint` / `design-audit:foundation` / `design-audit` | design:lint 0 findings; design-audit:foundation PASS; design-audit full run 271 errors / 394 warnings / 665 findings pre-existing baseline (no goal-router findings; pre-existing GuestUpsell heading warning line 45)                                                                                                              |
| `npm run check:module-boundaries`                                  | PASS (engineer gate)                                                                                                                                                                                                                                                                                                                |
| Frontend build / eslint touched files / format:check               | build passed; eslint on touched files 0; format:check passed (engineer gate, 2026-12-15)                                                                                                                                                                                                                                            |
| Shared-types tsc / backend typecheck / lint / backend unit         | shared-types tsc passed; backend typecheck/lint passed; backend unit 84 files / 861 tests passed (engineer gate, 2026-12-15)                                                                                                                                                                                                        |
| `test-storybook`                                                   | **not run at M1** — shared component `GuestUpsell` changed in `b00fa4d5` (optional `state` prop + registry description), no shared story file changed (Vitest-only repo; `test-storybook` optional). **Phase 5 re-run (Tier 2, 2026-12-15, HEAD `5e98b7cd`): exit 0 — 40 files / 158 tests**                                        |
| Browser capture of the running surface at `/learn/goal-router`     | **pending** — design-gate post-implementation browser capture remains for Story 30.8 verification artifact                                                                                                                                                                                                                          |

## Implementation Status

- **Status**: completed — M1 wizard surface landed 2026-12-15 (`1c384706`); handoff/return-path
  fixes and hook tests landed 2026-12-15 (`b00fa4d5`, `f5582d20`); design gate owner-approved
  2026-12-15; AC1–AC8 verified by code/tests (targeted 8 files / 53 tests; full suite 169 files /
  1274 tests). **Re-slice (2026-12-15):** AC9 was refined to its M1-scope guarantee (the router is
  not guarded; no `/learn/tone-gate` link is rendered in M1) and ticked with code/test evidence; the
  M2 additions (real preview content; `/learn/tone-gate` link) are owned by Stories 30.6 (AC3) and
  30.7 (AC1/AC3) — **AC1–AC9 verified, this story is `completed`**. Prior record (2026-12-15,
  before the re-slice): "AC9 (M2 preview content + tone-gate link) remains unticked … 30-5 stays
  `in-progress` for AC9 (M2) and the browser capture." Design-gate post-implementation browser
  capture of `/learn/goal-router` remains pending Story 30.8 (not a 30-5 AC);
  `apps/frontend/src/features/goal-router/docs/design.md` does not exist. M1 dependencies verified:
  30-2…30-4 `completed` and DB-verified on the Neon dev branch 2026-12-15 (`goal-router.test.ts`
  4/4). **Phase 5 close-readiness (2026-12-15, HEAD `5e98b7cd`; before the re-slice): NOT CLOSED** —
  Tier 2 green except pre-existing Gate 17 `check:load` and the KF-006 design-audit baseline; AC3
  M2-gated and 30-6…30-8 blocked on Epics 35/38 and Story 29-6, so Epic 30 still did not close at
  that pass. See the epic implementation README `## Phase 5 close — blocked (2026-12-15)` and the
  2026-12-15 re-slice record. **Epic close (2026-12-15, later):** owner-directed scope transfer
  (30.6 → Epics 35/38; 30.7 → Epic 29; 30.8 completed for the M1 evidence) → Epic 30 closed; see the
  implementation README `## Epic close — 2026-12-15`.
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: 1c384706 — `feat(story-30-5): add goal-router wizard surface`
  (fixes: `b00fa4d5` — `fix(story-30-4): gate handoff on draft and keep auth return path`;
  `f5582d20` — `fix(story-30-5): trim goal-router barrel and cover fixes with tests`)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
