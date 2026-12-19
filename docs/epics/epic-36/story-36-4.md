---
purpose: "Story 36-4 — mobile 320 px layout and e2e"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 36-4: Mobile 320 px Layout

**Status:** completed

## Requirement

**As a** mobile learner, **I want** the canvas to fit a 320 px screen, **so that** I can practise on a phone.

### Acceptance criteria

- [x] At 320 px width the grid and controls are not clipped and there is no horizontal scroll (e2e at 320 px).
- [x] Touch targets ≥ 28 px; the primary CTA ≥ 44 px.

### Rules

- Measure through tokens only; no hardcoded sizes.

## Verification

| Command                                           | Result                                                                    |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run e2e` (320 px, one trace-and-grade cycle) | pass: no horizontal scroll, no clipped controls, targets >= 28, CTA >= 44 |
| `npm run typecheck`                               | pass                                                                      |
| `vitest run src/features/writing-practice`        | pass (11 tests)                                                           |
| `eslint e2e src/features/writing-practice`        | pass                                                                      |

## Status

- Commits: test(epic-36): 320px layout and trace e2e
- Not done / limitations: none. The layout already fit 320 px from 36-3; this story removed the literal `min-height: 44px` in GradeControl.css (the shared Button `size="lg"` already measures >= 44 px) and added the e2e as a Playwright-library script (`apps/frontend/e2e/`), because `@playwright/test` is not installed.
