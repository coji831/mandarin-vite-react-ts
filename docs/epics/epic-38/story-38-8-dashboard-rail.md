---
purpose: "Story 38-8 — Dashboard audio-first rail"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 38-8: Dashboard audio-first rail

**Status:** planned

## Requirement

**As a** fast_casual learner, **I want** the daily plan strip to show the audio-first mix, **so that** I see today's plan.

`DashboardSections.tsx:71` hides `DailyPlanStrip` for `fast_casual` today.

### Acceptance criteria

- [ ] `DailyPlanStripView` renders for `fast_casual` from the server bands only. _Verify: component test._
- [ ] Guest and null track still hide it. _Verify: test._

### Rules

- No client-side band computation; the server response is the only source.

## Verification

| Command        | Result |
| -------------- | ------ |
| `npm run test` | —      |

## Status

- Commits: —
- Not done / limitations: —
