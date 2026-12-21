---
purpose: "Story 44-07 — Frontend: ContentPlanStrip on the dashboard, Made-for-You detail page at /learn/made-for-you, nudge opt-in control in Settings, Storybook-first"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 44-07: Frontend plan and Made-for-You

**Status:** planned

## Requirement

**As a** learner, **I want** to see my daily plan on the dashboard, build a Made-for-You lesson, and opt in to nudges, **so that** the content lane is usable.

The design is in the epic README's `## Design note (UI epics only)`. Components are imported from `@coji831/spine-react` at the call site, never re-exported through `src/shared/components/index.tsx`.

### Acceptance criteria

- [ ] `ContentPlanStrip` renders populated, loading, empty, error, offline and hidden (guest); verify with stories and component tests.
- [ ] `/learn/made-for-you` renders its states and has exactly one primary Button; verify with a component test and a page-inventory entry.
- [ ] The nudge Switch is in Settings with default off; guest hidden; verify with a test.
- [ ] Storybook covers the components; no page story is created; verify with `npm run test-storybook --workspace=@mandarin/frontend`.

### Rules

- Name the strip `ContentPlanStrip`; `DailyPlanStrip` belongs to Epic 35.
- Add `learn_made_for_you` to `apps/frontend/src/shared/constants/paths.ts`.
- Values read `var(--token)`; no page `max-width`; no page-scoped grid.

## Verification

| Command                                                  | Result                                 |
| -------------------------------------------------------- | -------------------------------------- |
| `npm run test-storybook --workspace=@mandarin/frontend`  | planned; filled at build               |
| `npm run check:page-inventory`                           | planned; filled at build               |

## Status

- Commits: none yet.
- Not done / limitations: all of it; planned.
