---
purpose: "Implementation spec for story 30.5 — the goal-router wizard surface at /learn/goal-router (wizard/focus, Step N of 4, 18 registry components, ProgressBar + step text, shared-component stories only, preview seam with honest EmptyState)"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 30-5: Goal-Router Wizard Surface

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-5-goal-router-wizard-surface.md`](../../business-requirements/epic-30-goal-based-router/story-30-5-goal-router-wizard-surface.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — M1 unblocked for implementation for questions/confirm/commit (Q7/Q8 approved
> 2026-12-15); preview real sample blocked on 30.6; post-gate link blocked on 30.7

## Technical Scope

Build the goal-router surface at route `/learn/goal-router` (owner-approved Q7, 2026-12-15) as a
`wizard` archetype, `focus` mode, `wizard` measure (720px) surface with four steps
(`Step N of 4`): objective + conditional syllabus field; timeline (+ hours hint); handwriting
tolerance; preview + confirm/result. Shared-component stories are the contract for the registry
closed state sets; the surface states are covered by RTL integration + a11y tests (no page/feature
story). Components come from the 18 confirmed registry components in
[design-spec.md](design-spec.md); step position uses `ProgressBar` + step-position text (`PageHeader`
eyebrow "Step N of 4" + live region), not spine `Stepper`; no local component registration; the
preview step is wired to the provider seam and renders an honest `EmptyState` when no provider
exists; no component is invented.

Measured 2026-12-15: `.github/component-registry.json` has 46 components (all 18 named exist);
spine-react 0.10.0 ships `Stepper` (`index.d.ts:1171`) but
`apps/frontend/src/shared/components/index.tsx` does not re-export it and it is not in the registry;
`.github/page-inventory.json` has 1 wizard entry (`/learn/foundations`, `FoundationsPage`,
`wizard`/`focus`, `conforms`); `apps/frontend/src/shared/constants/paths.ts:10-63` has no goal-router
constant; `apps/frontend/src/features/` has 15 features — none goal-router.

**Files:**

- goal-router feature surface — **NEW** (feature folder and component names fixed at implementation)
- `apps/frontend/src/shared/constants/paths.ts` — update: add the goal-router route constant
  (approved `/learn/goal-router` — Q7, 2026-12-15)
- router entry (learn routes) + `.github/page-inventory.json` — update: route row (`archetype:
wizard`, `mode: focus`, `measure: wizard`, `gutter: default`, `header: PageHeader`, `status:
conforms`) when the route lands
- shared-component stories — **no new shared component** (the 18 registry components already pass
  `check:registry-stories`; no page/feature story, no registry state additions)
- shared barrel `apps/frontend/src/shared/components/index.tsx` — **no change** (no spine `Stepper`
  re-export)
- RTL integration + a11y state-matrix tests — **NEW**

## Implementation Details

### Steps (planned)

| Step | Content                                                                                                                                                                                                                                                                 | Primary CTA                                     |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1    | Objective (`RadioGroup`: `certification` / `everyday` / `not_sure` — "Not sure — start with Standard HSK (changeable later)") + conditional syllabus field (certification only; only `"2025"` (HSK 3.0) — Q3 approved 2026-12-15; never an unmodelled "HSK 2.0" choice) | Continue                                        |
| 2    | Timeline (`RadioGroup`: `within_3m` / `3_to_6m` / `6_to_12m` / `open`) + resulting hours helper text (7/5/3/2 — Q2 approved 2026-12-15)                                                                                                                                 | Continue                                        |
| 3    | Handwriting tolerance (`RadioGroup`: `avoid` / `some` / `want`)                                                                                                                                                                                                         | Continue                                        |
| 4    | Preview of both loops (provider seam, read-only; honest `EmptyState` when no provider) + result summary (`Card`: track · hours · syllabus? · "changeable later" note)                                                                                                   | Start Standard HSK / Start Fast Casual (commit) |

Back is `Button variant="ghost"`; the confirm CTA is the only commit; the preview step never POSTs.

### Component composition

Per [design-spec.md §5](design-spec.md): the 18 registry components — `PageShell`, `PageHeader`,
`PageStack`, `ProgressBar`, `Box`, `RadioGroup`, `Card`, `Badge`, `Chip`, `Button`, `TextLink`,
`Icon`, `Spinner`, `LoadingScreen`, `ErrorScreen`, `EmptyState`, `GuestUpsell`, `Tabs`. No spine
`Stepper`; no local component registration; no new loop-preview component (`BlueprintStepper`,
`ToneContourCard`, `TonePairDrills` are not used).

### States, a11y, Storybook rule

- Surface states: `default`, `hover`, `focus-visible`, `active`, `selected`, `disabled`,
  `submitting`, `error`, `empty`, `edge` — covered by RTL integration + a11y tests.
- A11y (WCAG 2.2 AA): live-region step announcement; focus moves to the new step heading; position
  stated in text; labels/legends on `RadioGroup`; colour never the sole signal; keyboard operable;
  320px reflow; touch targets sized; one saturated primary fill per step.
- Storybook: shared-component stories only (no page/feature story).
- No client-side authority: display/prefill from the shared matrix only; commit is server-validated.

## Architecture Integration

```
Router (/learn/goal-router) → GoalRouterPage (30.5) — wizard / focus / measure wizard (720px)
  ├─ reads shared goal-router constants (30.1) for labels/helper text/prefill only
  ├─ preview step → provider seam (30.6, M2) — honest EmptyState until providers exist
  ├─ confirm CTA → proposed decision endpoint (30.3)
  ├─ guest commit → session-local storage + GuestUpsell (30.4)
  └─ gate link → /learn/tone-gate (30.7, M2; not guarded)
```

## Technical Challenges & Solutions

**None yet** — this is a planned story. Known design constraints resolved in the design spec: no
spine `Stepper` (step position is `ProgressBar` + text); preview never commits and never shows fake
content; shared-component stories only (page/feature stories are retired).

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: the surface's commit target is the proposed decision endpoint
      (not in `ROUTE_PATTERNS`, not implemented); the route `/learn/goal-router` is proposed and not
      in `paths.ts`; no goal-router or tone-gate route exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (16 modules) and
      `apps/frontend/src/features/` (15 features — none goal-router); the 18 components exist in
      `.github/component-registry.json`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — the
      surface renders server state; no preview data source exists (honest `EmptyState`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (not yet run — story is `planned`):

| Check                                                                  | Result            |
| ---------------------------------------------------------------------- | ----------------- |
| `npm run check:registry-stories` stays green (no new shared component) | not run (planned) |
| RTL integration + a11y tests cover the surface state matrix            | not run (planned) |
| `npm run check:page-inventory` after the route row lands               | not run (planned) |
| Preview/back paths: no decision POST, no storage write                 | not run (planned) |
| Confirm CTA: one POST, double-submit guarded, errors never advance     | not run (planned) |
