---
purpose: "Story 40-5 — Pivot status and readiness endpoint (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 40-5: Pivot status and readiness

**Status:** planned

## Requirement

**As a** learner, **I want** to see where I am against the pivot and how ready I am, **so that** the change to clean hànzi is never a surprise.

The status replaces the always-false pivot fixture that Epic 39 left in place.

### Acceptance criteria

- [ ] `GET /v1/progression/pivot-status` returns `{ pivoted, track, masteredSpoken, threshold, readiness: { dependencyRatio, homophoneClusters } }`, with an OpenAPI entry.
- [ ] The route is added to `ROUTE_PATTERNS` as `progressionPivotStatus` in the same commit.
- [ ] `PIVOT_SIGNAL_FIXTURE` (`apps/backend/src/modules/readers/services/pivotSignal.ts`, lines 20-23) is replaced by the real provider; the `PIVOT_SIGNAL` token is kept.
- [ ] `dependencyRatio` is trailing-7-day reveal taps divided by reader tokens opened, and is `null` when the denominator is 0.
- [ ] `homophoneClusters` is trailing-7-day wrong IME candidates grouped by Pinyin syllable.
- [ ] Readiness never changes `pivoted`.

### Rules

- Readiness is diagnostic only. It is never a score and never blocks the pivot (binding AC5).
- Recommended default (owner delegated, 2026-12-20): the two metric definitions in the README BR pre-answers.

## Verification

| Command                       | Result            |
| ----------------------------- | ----------------- |
| `npm run test` (apps/backend) | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none recorded.
