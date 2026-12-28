---
purpose: "Story 51-4: Today everyday and HSK views on the / route"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-4: Today everyday and HSK views

**Status:** completed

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

| Command                                                                                             | Result                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full` (run with `NODE_OPTIONS=--no-experimental-webstorage`)                          | Pass: 367 files / 3727 tests, 315 files / 2519 tests, 1 file / 16 tests. The reachability gate (`pageReachability.test.tsx`) was red until the setup links were kept on `/`; green after.                                                                     |
| `npm run build`                                                                                     | Pass (frontend type-check and build; backend and shared packages build).                                                                                                                                                                                      |
| `npm run lint`                                                                                      | Pass, 0 errors (34 warnings, all in files outside this story).                                                                                                                                                                                                |
| `npm run lint:css --workspace=@mandarin/frontend`                                                   | Pass, 0 errors (6 warnings: `!important` in existing stylesheets outside this story).                                                                                                                                                                         |
| `npm run design-audit:foundation`                                                                   | Pass: 0 page-anatomy findings; no finding names a file this story touched.                                                                                                                                                                                    |
| `npm run check:registry-stories`, `npm run check:module-boundaries`, `npm run check:page-inventory` | Pass.                                                                                                                                                                                                                                                         |
| `npm run format:check`                                                                              | Touched files clean. Four backend files (`*-openapi.test.ts`, `openapi.yaml`) from 51-1 and 51-2 are not formatted; not touched here.                                                                                                                         |
| Dashboard and Today tests (`src/pages/__tests__/Dashboard.test.tsx`, `src/features/today`)          | Pass: loading skeleton, signed-in Today (focus `aria-pressed`, Start), guest keeps the guest dashboard; focus toggle, HSK shortcuts, Start to `/session`, step-list failure draws no card; `today-back` notice, plan, Start small and See everything waiting. |

## Status

- Commits: recorded by `npm run epic:close`.
- Built: `features/today` (`TodayView` for everyday and HSK; `TodayBackView`; `useTodayView`; `dailyStepListService`; `stepLine`); `/` renders `TodayView` for a signed-in learner; `Button` forwards `aria-pressed`; the dashboard feature design doc records the split.
- Not done / limitations:
  - A guest keeps the current dashboard on `/` until 52.
  - Stub (`today-back`): not reached from `/`. The activity check returns "no activity", so the 3-day gap (question 5) never fires. Replaced by epic 53 (the activity definition, roadmap contract "What counts as activity for Progress"). Pinning test: none yet; `apps/frontend/src/features/today/components/__tests__/TodayBackView.test.tsx` covers the component only, not the non-reach.
  - Stub (Read and Write kinds): the step list has two kinds (`review_due`, `new_words`). The wireframe copy "Read 1 short story · Use 1 word" (everyday) and "Write 5 characters · Read 1 passage" (HSK) has no kind in the list, so those lines are not drawn. Replaced by epic 54 (reader step) and epic 55 (HSK writing step). Pinned by the kinds test in 51-2 (`assistant-daily-steps-openapi.test.ts`).
  - Loading, error and empty screens are story 51-5: the plan card is not drawn while the list loads or after it fails, and an empty list shows "Nothing due today" with no run counts (the `today-done` card, 51-5).
  - Stub ("Study setup" links): `/start` and `/start/tone` stay below Today on `/`, because `pageReachability` needs them. Replaced by epic 52 (First visit owns `/start` and `/start/tone`). Pinning test: none yet; `DashboardPage.tsx` holds `SETUP_LINKS` and no test asserts them on `/`.
  - The focus save-failure (`saveFailed`) is returned by `useFocus` but not drawn; 51-5 owns the error treatment.
  - `DashboardSections`, `DashboardWelcome` and `DailyPlanStrip` are no longer mounted on `/` for a signed-in learner; their components remain (and their own tests) until a cleanup.
  - Button: the repo wrapper now forwards `aria-pressed`, which the focus toggle needs.
  - The Menu is the global `AppTopBar`; the title row does not add a second Menu.
