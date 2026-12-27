---
purpose: "Story 51-4: Today everyday and HSK views on the / route"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-4: Today everyday and HSK views

**Status:** planned

## Requirement

**As a** learner, **I want** Today to show my plan and one Start, **so that** I begin what is due in one tap.

Replaces the dashboard shown on `/` (`dashboard_page` in `apps/frontend/src/shared/constants/paths.ts`). The current
`DailyPlanStrip` (`apps/frontend/src/features/dashboard/components/DailyPlanStrip.tsx`) navigates to `/session`.

### Acceptance criteria

- [ ] `today-everyday`, `today-hsk` and `today-back` render for a signed-in learner with the focus from 51-1.
- [ ] Frame: title and Menu, focus toggle (spine `Button` `control` / `control-active`, `aria-pressed`), plan card,
      full-width primary Start, then the secondary block.
- [ ] Everyday secondary block: "Practise speaking". HSK: "HSK shortcuts" with Writing, Mock exam and Words left,
      linking to the pages that exist today (rebuilt in 55).
- [ ] `today-back` has no focus toggle: the welcome notice, the plan card, "Start small" (primary) and "See everything
      waiting" (secondary, to `/progress`).
- [ ] Start navigates to `/session` (`session_page`).

### Rules

- No `max-width` or page grid in page CSS; use `PageShell` / `PageHeader` / `PageStack` / `PageGrid`.
- Page not a `components/` state holder; the hook calls the service, never `apiClient` from a component.

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: a guest keeps the current dashboard on `/` until 52.
