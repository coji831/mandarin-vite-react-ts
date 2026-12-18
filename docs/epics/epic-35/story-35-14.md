---
purpose: "Story 35-14 — useLoopPreviews wired to GET /v1/goal-router/preview and GoalRouterPreviewStep rendering real + fixture loop cards without committing"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-14: Goal-Router Preview Step Consumes Real Providers

**Status:** planned

## Requirement

**As a** learner in the goal router, **I want** the preview step to show both loops from the real
providers (with a fixture for `fast_casual`) and never commit on preview, **so that** I can compare
loops before committing a track.

`useLoopPreviews` returns both previews as `null` with no network call in M1 (P7; D3).

### Acceptance criteria

- [ ] `useLoopPreviews` calls `ROUTE_PATTERNS.goalRouterPreview`, exposes `{ isLoading, error,
standardHsk, fastCasual, retry }`, and accepts an injectable source. _Verify: hook tests._
- [ ] `GoalRouterPreviewStep` renders non-null loop cards, a null slot → honest `Empty`, loading
      `Skeleton` cards with `aria-busy`, error `Alert` + ghost `Button` retry; both loops render with
      the injectable fixture provider. _Verify: RTL tests._
- [ ] RTL proves preview issues no decision POST and no storage write; commit still issues one POST +
      one `goal_router` history row; AC3 evidence recorded. _Verify: RTL tests._
- [ ] `GoalRouterCommitArea` is unchanged; the `fast_casual` null slot shows the pinned per-slot
      `Empty` copy. _Verify: RTL tests._

### Rules

- Preview is read-only: no commit control in the step, no focus trap; existing `wizard` archetype
  (720 px), no new page archetype.
- Copy stays in `features/goal-router/constants/`; the existing `PREVIEW_EMPTY_*` copy is reused for
  the both-null case.
- Existing names stay: `GoalRouterPreviewStep`, `useLoopPreviews`.

## Verification

| Command                         | Result                    |
| ------------------------------- | ------------------------- |
| `npm run test:changed:frontend` | pending — filled at close |
| `npm run build:frontend`        | pending — filled at close |
| `npm run format:check:changed`  | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: the real `fast_casual` adapter is epic 38 (fixture provider proves both
  loops here).
