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

### Screens

Frame for all three: title row (h1, Menu right), then the focus toggle (`today-everyday`, `today-hsk` only), the plan
card, the full-width primary Start, then the secondary block. Tabs at the bottom.

| Screen           | Controls (variant · text → target)                                                                                                                                                                                                                          | States                                                                                                                                                                                                                 | Value sources                                                                                                                                                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `today-everyday` | `Button` `control-active` "Everyday" (`aria-pressed`); `Button` `control` "HSK" → `today-hsk`; `Button` `primary` "Start" → `session-front` (full width); `Button` `secondary` "Practise speaking" → `speak`                                                | Button set: default, hover, focus, pressed, disabled, loading (owner confirms loading). Start has no empty or error row: marked not applicable (a button has no list to be empty in; error shows in the alert of 51-5) | "About 12 minutes" and "Review 14 words · Read 1 short story · Use 1 word": the step list (51-2). "Speaking this week: 20 of 60 minutes": epic 56, not shown here until 56 (decided, question 7: the button ships now)                                    |
| `today-hsk`      | `Button` `control` "Everyday" → `today-everyday`; `Button` `control-active` "HSK" (`aria-pressed`); `Button` `primary` "Start" → `session-front`; secondary row: `Button` `secondary` "Writing" → `write`, "Mock exam" → `test-intro`, "Words left" → `hsk` | as `today-everyday`                                                                                                                                                                                                    | "About 15 minutes" and "Review 14 words · Write 5 characters · Read 1 passage": the step list (51-2). "HSK shortcuts" heading is text. Shortcut targets are the existing pages until epic 55 (decided, question 10: shown, linking to the existing pages) |
| `today-back`     | no focus toggle. Neutral alert "Welcome back. Here is a small session; the rest can wait."; `Button` `primary` "Start small" → `session-front`; `Button` `secondary` "See everything waiting" → `progress`                                                  | as above; the alert is a neutral status (no action)                                                                                                                                                                    | "About 5 minutes" and "Review 8 words": the step list (51-2). When it shows: no activity for 3 days or more (decided, question 5)                                                                                                                         |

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
