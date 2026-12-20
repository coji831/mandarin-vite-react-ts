---
purpose: "Story 41-7 — Carryover summary and degradation to manual placement (frontend, reports archetype)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-7: Carryover summary and degradation

**Status:** planned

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

## Verification

| Command                                                           | Result |
| ----------------------------------------------------------------- | ------ |
| `npm run test --workspace=@mandarin/frontend` (summary component) | —      |

## Status

- Commits: none yet.
- Not done / limitations: none planned.
