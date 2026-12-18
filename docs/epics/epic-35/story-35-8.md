---
purpose: "Story 35-8 — useDailyPlan hook and DailyPlanStrip container mounted in DashboardSections with loading/empty/gated/error states"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-8: Dashboard Daily-Plan Strip

**Status:** completed

## Requirement

**As a** learner on the Standard HSK track, **I want** a daily-plan strip on the dashboard showing
today's banded study plan, **so that** I can start the composed session from the existing overview
surface.

No daily-plan strip exists today; `DashboardPage` renders `DashboardWelcome` / `DashboardSections` /
`DashboardGuest` + `ToneDemoCard` (P5; D14).

### Acceptance criteria

- [x] `features/dashboard` service `studyQueueService.ts` + hook `useDailyPlan.ts` →
      `GET ROUTE_PATTERNS.studyQueue`; maps 403 → gated, `activeTrack: null` → choose-track,
      `fast_casual` → hidden, error → retry. _Verify: hook tests._
- [x] `DailyPlanStrip` uses only registry/spine components (`Box`, `Badge`, `Chip`, `Button`,
      `Skeleton`, `Empty`, `Alert`, `Icon`), mounted in `DashboardSections` after `ToneDemoCard`;
      actions secondary/ghost; no `Progress`. _Verify: RTL + component story with props-based states
      (no hooks/services in stories)._
- [x] RTL tests for loading/populated/empty/gated/error; no guest render; no new archetype. _Verify:
      RTL tests._
- [x] `degraded: true` band shortfall shows server band values with a text note, not an error.
      _Verify: RTL test._

### Rules

- `DashboardGuest` and `DashboardWelcome` are untouched; overview archetype (960 px), no new
  shell/anatomy.
- Strip is `<section aria-labelledby="daily-plan-title">` with `h2`; `PageHeader` keeps the only
  primary CTA (one-primary-CTA law).
- Hidden for `fast_casual` and guests; gated CTA links to `learn_tone_gate`; no-track CTA links to
  `learn_goal_router`; band percentages are text in `Chip`s, never colour-only.
- Registry scope D1: `DailyPlanStrip` is a feature container — no registry entry; new containers use
  `Box` (no raw wrappers); anti-slop (no gradient, glass, glow, emoji, raw shadows or hardcoded
  values).

## Verification

| Command                                                                                                                 | Result                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:changed:frontend`                                                                                         | Pass — 9 files / 74 tests (daily-plan utils, service, hook, component RTL + Dashboard/DashboardGuest integration)                      |
| `npm run build:frontend`                                                                                                | Pass — `tsc -b && vite build`, 0 type errors                                                                                           |
| `npm run check:registry-stories`                                                                                        | Pass — 42 shared components; no registry entry for the feature container (scope D1)                                                    |
| `npm run format:check:changed`                                                                                          | Pass — 25 changed files formatted                                                                                                      |
| `npm run lint`                                                                                                          | Pass — 0 errors (30 pre-existing warnings, none in the change)                                                                         |
| `npm run build`                                                                                                         | Pass — all workspaces build (backend `tsc` + openapi copy, frontend `tsc -b && vite build`)                                            |
| `npm test`                                                                                                              | Pass — frontend 9 files / 74 tests; shared-constants 9 / 73; shared-utils 3 / 82; backend no changed test files; shared-types no tests |
| `npm run check:page-inventory`                                                                                          | Pass — 23 entries (21 conforming, 2 pre-existing diverges `/learn`, `/learn/basic`)                                                    |
| `npm run design-audit:foundation`                                                                                       | Pass — 0 page-anatomy, mode/chrome or session/route findings                                                                           |
| `npm run check:design-parity`                                                                                           | Pass — 45 token/var pairs                                                                                                              |
| `npm run check:module-boundaries`                                                                                       | Pass — shared never imports features/modules; naming guard clean                                                                       |
| `npm run check:doc-links`                                                                                               | Pass — spine canary re-pinned (136 direct spine imports); 127/127 baseline, 0 new, 0 stale                                             |
| `cd apps/frontend && npx vitest run src/features/dashboard src/pages/__tests__/Dashboard.test.tsx --project=!storybook` | Pass — 6 files / 48 tests                                                                                                              |
| `cd apps/frontend && npx vitest run --project=storybook src/features/dashboard/components/DailyPlanStrip.stories.tsx`   | Pass — 1 file / 6 story tests (default/loading/empty/gated/error/degraded) including the hard axe gate                                 |
| `cd apps/frontend && npx vitest run --project=!storybook` (full FE suite)                                               | Pass — 200 files / 1,539 tests (no regressions)                                                                                        |

## Status

- Commits: `feat(story-35-8): add dashboard daily plan strip` — `features/dashboard/services/studyQueueService.ts`
  (`fetchStudyQueue(limit?)` → `GET ROUTE_PATTERNS.studyQueue`, fail-fast `_skipRetry`, typed
  `StudyQueueGatedError` on 403 `TONE_GATE_REQUIRED`); `features/dashboard/hooks/useDailyPlan.ts`
  (closed state machine `loading` / `populated` / `no-track` / `gated` / `hidden` / `error` +
  `retry`, exposing the server `degraded` flag; guests and `fast_casual` hide without issuing the
  request; response `activeTrack: "fast_casual"` also hides); `DailyPlanStripView` (props-based:
  `<Box as="section" variant="card" aria-labelledby="daily-plan-title">` with `h2` "Today's standard
  plan", `Badge` "Standard HSK", item-count `Chip`, band `Chip`s with server percentages as text
  (writing names the official subset), secondary "Start today's session" → existing review entry
  `/practices/review` (no composed session route exists, so no route was invented), `Skeleton` +
  disabled Start loading with `aria-busy`, `Empty` + secondary "Open the goal router" →
  `learn_goal_router` for no-track, `Empty` + ghost "Take the tone gate" → `learn_tone_gate` for
  gated, `Alert tone="error"` + ghost "Try again" for error, degraded text note with the server band
  values and no fabricated anchors; no `Progress`; all actions secondary/ghost); `DailyPlanStrip`
  container (useDailyPlan + navigation) mounted in `DashboardSections` after `ToneDemoCard`
  (`DashboardGuest` and `DashboardWelcome` untouched); props-based story
  `DailyPlanStrip.stories.tsx` renders `DailyPlanStripView` only (no hooks/services/API); fixture and
  RTL/hook/service/utils tests; `features/dashboard/docs/design.md` updated with the shipped
  component tree and data flow.
- Not done / limitations: strip only; the weekly speaking target rail is epic 37. The composed
  review+quiz session route does not exist yet, so the secondary CTA opens the existing review
  entry (`/practices/review`) and is labelled "Start today's session" per the approved design note.
  The `hidden` state renders nothing and is covered by RTL tests rather than a story (per the design
  note's "guest not rendered").
