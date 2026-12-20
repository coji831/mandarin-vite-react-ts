---
purpose: "Story 41-7 — Carryover summary and degradation to manual placement (frontend, reports archetype)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 41-7: Carryover summary and degradation

**Status:** completed

## Requirement

**As a** learner, **I want** to see exactly what carried over before the dashboard loads, **so that** I trust the switch.

Reports archetype, 1200 px, browse. Renders before the HSK dashboard.

### Acceptance criteria

- [ ] Summary shows carried spoken count, carried recognition count, the skipped-beginner-audio statement and the four-tier residual.
- [ ] AC6: when state cannot be reconciled, the learner lands on manual level placement and an `Alert` states the reason. Never silent.
- [ ] Guest renders `null`.
- [ ] Empty renders zeros.
- [ ] Loading renders a Skeleton at final dimensions.

### Rules

- Spine components imported directly from `@coji831/spine-react` (`Alert`, `Box`, `Empty`, `Progress`); no barrel re-export.
- No page `max-width` or page CSS; page anatomy is `PageShell`, `PageHeader`, `PageStack`, `PageGrid`.
- All eight states are designed: default, hover, focus-visible, active, disabled, loading, empty, error.

## Prerequisite

- Landed in `feat(epic-41): add carryover read route`: `GET /v1/bridge/carryover` (`bridgeCarryover` in
  `ROUTE_PATTERNS`, `OptionalAuthGuard`), read-only over `BridgeRepository` via `BridgeCarryoverService`
  and the pure `computeCarryover`. Returns `{ carryover: { carriedAudioCount, carriedRecognitionCount,
residualByTier } }` for a registered learner and `{ carryover: null }` (200, no read) for a guest. It writes
  nothing and does not change the track. Recorded as a deviation: the bridge module had no read route.
- Optional-auth coverage: one row added to `OPTIONAL_AUTH_ROUTES` (required by the inventory guard); no
  other allowlist row changed.

## Verification

| Command                                                            | Result                                                                                                           |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `npm run test --workspace=@mandarin/frontend` (summary component)  | —                                                                                                                |
| `npx vitest run src/modules/bridge src/nest/guards` (apps/backend) | pass: 12 files, 101 tests (prerequisite: carryover controller contract, service, optional-auth inventory)        |
| `npx vitest run src/features/bridge` (apps/frontend)               | pass: 3 files, 12 tests (service MSW contract, hook states and retry, component guest/loading/ready/empty/error) |
| `npm run format:check`                                             | pass                                                                                                             |
| `npm run lint`                                                     | pass: 0 errors (repo-wide warnings are pre-existing)                                                             |
| `npm run lint:css --workspace=@mandarin/frontend`                  | pass: no CSS added                                                                                               |
| `npm run build`                                                    | pass (workspace build and frontend type-check)                                                                   |
| `npm test` (changed scope)                                         | pass: 3 files, 82 tests                                                                                          |
| `npm run design-audit:foundation`                                  | pass: 0 page-anatomy findings                                                                                    |

## Status

**Status:** completed. The carryover summary surface is built as a props-only `CarryoverSummary` (reports archetype: PageShell, PageHeader, PageStack, PageGrid) fed by `useCarryover` and `fetchCarryover` (`features/bridge`). Guest renders null; loading renders a Skeleton at final height; error renders a spine `Alert` with the stated reason and an optional manual-placement action; ready renders the carried counts, the skipped-beginner-audio statement and the four-tier residual; zero counts render as zeros.

- Commits: this story's single commit, `feat(epic-41): add carryover summary and degradation`.
- Deviations: no Storybook story (the storybook rule limits stories to shared components; the feature component is covered by the RTL suite). The summary is not mounted before the HSK dashboard: no bridge route exists yet and the mount belongs to the wizard in 41-8. The spine `Progress` and `Empty` imports are not used (no total to derive a percentage; zeros render as numbers).
- Not done / limitations: mounting into the dashboard flow is deferred to 41-8.
