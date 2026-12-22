---
purpose: "Story 44-07 — Frontend: ContentPlanStrip on the dashboard and the Made-for-You detail page at /learn/made-for-you, Storybook-first. The nudge settings control is an explicit deferral (the opt-in store does not exist)."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 44-07: Frontend plan and Made-for-You

**Status:** completed

## Requirement

**As a** learner, **I want** to see my daily plan on the dashboard and build a Made-for-You lesson, **so that** the content lane is usable.

The design is in the epic README's `## Design note (UI epics only)`. Components are imported from `@coji831/spine-react` at the call site, never re-exported through `src/shared/components/index.tsx`.

### Acceptance criteria

- [x] `ContentPlanStrip` renders populated, loading, empty, error, offline and hidden (guest); verified with `ContentPlanStripView.stories.tsx` and `features/content-plan/components/__tests__/`.
- [x] `/learn/made-for-you` renders its states and has exactly one primary Button; verified with `pages/learn/made-for-you/__tests__/MadeForYouPage.test.tsx`, `features/made-for-you/components/__tests__/MadeForYouPanel.test.tsx` and the page-inventory entry.
- [ ] DEFERRED to Epic 46 (story 46-2): the nudge Switch in Settings (default off, guest hidden). Not built in this story. Reason: the opt-in store does not exist (44-05 fails closed), so a Settings control would save to nothing. Re-homed 2026-12-22; see the epic README, Deferrals.
- [x] Storybook covers the components (`ContentPlanStripView` states, `MadeForYouPanel` states); no page story is created.

### Rules

- The strip is named `ContentPlanStrip`; `DailyPlanStrip` belongs to Epic 35 and was not touched.
- `learn_made_for_you` is added to `apps/frontend/src/shared/constants/paths.ts` (`learn_page + "/made-for-you"`) and to the `shared/constants` barrel.
- Values read `var(--token)` through spine components only; this story adds no CSS and no page `max-width` or page grid.
- The backend contracts are unchanged: `GET /v1/assistant/daily-plan` (44-04) and `POST /v1/assistant/generate/content` (44-03). Shared types are imported from `@mandarin/shared-types`.

## Build decisions (owner delegated; recommendation taken)

- Quota figures come only from the server: the guest remaining count is `quotaRemaining` from the last successful generate; the reset time is `resetAt` from that response; a 429 `QUOTA_EXHAUSTED` shows the server `message`. No count or time is hardcoded.
- The guest remaining count is unknown until the first generate (the daily-plan response carries no quota). Before that the guest sees a sign-in prompt instead of a count.
- "Start lesson" (primary, shown when a lesson is populated) moves focus to the lesson heading. A lesson player does not exist yet, so there is no other destination.
- The dashboard strip's "Open Made for you" secondary button shows only when the server reports the `made_for_you` task as available.
- Plan failure on the dashboard is an Alert with a retry action, not a hidden block. A summary failure hides the summary line and shows no Alert.

## Verification

| Command                                                 | Result                                                                                                     |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run test-storybook --workspace=@mandarin/frontend` | 59 files, 251 tests pass                                                                                   |
| `npm run check:page-inventory`                          | pass (`/learn/made-for-you` entry conforms: detail, focus, PageShell, PageHeader)                          |
| `npm run check:module-boundaries`                       | pass                                                                                                       |
| `npm run check:registry-stories`                        | pass                                                                                                       |
| `npm run check:closure`                                 | pass                                                                                                       |
| `npm run design-audit:foundation`                       | pass: 0 page-anatomy findings; the full spine audit reports no finding in `content-plan` or `made-for-you` |
| `npm run design-audit`                                  | 276 errors, 405 warnings, all pre-existing and outside this story's files (none reference the new paths)   |
| `npm run lint`                                          | pass                                                                                                       |
| `npm run lint:css --workspace=@mandarin/frontend`       | pass                                                                                                       |
| `npm run build`                                         | pass (includes `tsc -b`)                                                                                   |
| `npm run format:check`                                  | pass                                                                                                       |
| `npm run test:full`                                     | pass: backend 280 files / 2941 tests; frontend 268 files / 2089 tests                                      |
| `npm test` (changed scope)                              | pass                                                                                                       |
| `npm run check:commit-message`                          | run on the commit (gate 21)                                                                                |

## Status

- Commits: one (`feat(epic-44): frontend content plan strip and made-for-you page (44-07)`); SHA derived at epic close.
- Built: `features/content-plan/` (ContentPlanStrip container, ContentPlanStripView, useContentPlan, contentPlanService); `features/made-for-you/` (MadeForYouPanel, useMadeForYou, madeForYouService, constants); `pages/learn/made-for-you/MadeForYouPage.tsx`; `DashboardPage` renders the strip under `PageStack`; `/learn/made-for-you` route, `pageChrome` entry and `page-inventory.json` entry.
- Tests: strip states (container and view), hook refusal mapping (409, 429, 422, offline, guest counts), panel states, page composition and the axe sweep for the new route.
- Not done / limitations:
  - The nudge settings control (AC3) is deferred to Epic 46 story 46-2, as recorded above.
  - "Start lesson" focuses the lesson heading; there is no lesson player yet. Receiver: Epic 46 story 46-3 (in-page stepper), re-homed 2026-12-22.
  - The guest remaining count is unknown until the first build.
  - `features/audio-first` `useOnlineStatus` is reused; its duplicate in the assistant feature is not consolidated here.
