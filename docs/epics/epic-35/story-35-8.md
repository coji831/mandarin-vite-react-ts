---
purpose: "Story 35-8 — useDailyPlan hook and DailyPlanStrip container mounted in DashboardSections with loading/empty/gated/error states"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-8: Dashboard Daily-Plan Strip

**Status:** planned

## Requirement

**As a** learner on the Standard HSK track, **I want** a daily-plan strip on the dashboard showing
today's banded study plan, **so that** I can start the composed session from the existing overview
surface.

No daily-plan strip exists today; `DashboardPage` renders `DashboardWelcome` / `DashboardSections` /
`DashboardGuest` + `ToneDemoCard` (P5; D14).

### Acceptance criteria

- [ ] `features/dashboard` service `studyQueueService.ts` + hook `useDailyPlan.ts` →
      `GET ROUTE_PATTERNS.studyQueue`; maps 403 → gated, `activeTrack: null` → choose-track,
      `fast_casual` → hidden, error → retry. _Verify: hook tests._
- [ ] `DailyPlanStrip` uses only registry/spine components (`Box`, `Badge`, `Chip`, `Button`,
      `Skeleton`, `Empty`, `Alert`, `Icon`), mounted in `DashboardSections` after `ToneDemoCard`;
      actions secondary/ghost; no `Progress`. _Verify: RTL + component story with props-based states
      (no hooks/services in stories)._
- [ ] RTL tests for loading/populated/empty/gated/error; no guest render; no new archetype. _Verify:
      RTL tests._
- [ ] `degraded: true` band shortfall shows server band values with a text note, not an error.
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

| Command                          | Result                    |
| -------------------------------- | ------------------------- |
| `npm run test:changed:frontend`  | pending — filled at close |
| `npm run build:frontend`         | pending — filled at close |
| `npm run check:registry-stories` | pending — filled at close |
| `npm run format:check:changed`   | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: strip only; the weekly speaking target rail is epic 37.
