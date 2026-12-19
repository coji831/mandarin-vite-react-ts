---
purpose: "Story 39-7 — Browse recommendation strip"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 39-7: Browse recommendation strip

**As a** learner on the Browse dashboard, **I want** up to three suggested passages with a reason, **so that** I can pick my next reading and dismiss the ones I do not want.

The strip renders on the dashboard only, per A32; it never renders on the reader route.

## Acceptance criteria

- [x] The strip renders at most three cards on the Browse dashboard (`DashboardPage`, overview archetype, via `DashboardWelcome` and `DashboardSections`), each with its reason line. Verify: component test.
- [x] Dismissed `passageId`s persist in `localStorage` and stay hidden on reload. Verify: story assertion.
- [x] Dismiss is labelled with the passage title; focus moves on dismiss. Verify: component test.
- [x] Empty and error responses hide the section; guests see no strip. Verify: component test.

## Rules

- Spine `Card`, `Badge` (HSK level) and `TextLink`; the dismiss control is composed by the consumer. Engineer verifies `spine://components/Card` before starting.
- No strip inside the reader route (A32).
- Depends on 39-6.

## Verification

| Command                                                                                              | Result                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spine `Card` contract (`apps/frontend/node_modules/@coji831/spine-react/dist`, v0.10.0)              | Props are `title`, `subtitle`, `supportingText`, `icon`, `badge`, `isLocked`, `href`, `onClick`, `className`. No actions slot. Dismiss composed beside it. |
| `npm run format:check`                                                                               | Pass (all matched files Prettier-clean)                                                                                                                    |
| `npm run lint`                                                                                       | 0 errors; 30 warnings, none in touched files (pre-existing)                                                                                                |
| `npm run lint:css --workspace=@mandarin/frontend`                                                    | 0 errors; 6 warnings, none in touched files (pre-existing)                                                                                                 |
| `npm run build`                                                                                      | Pass (`tsc -b` and `vite build`, all workspaces)                                                                                                           |
| `npm test` (changed scope)                                                                           | Pass                                                                                                                                                       |
| `npm run test:full`                                                                                  | Pass: backend 207 files / 2203 tests; frontend 235 files / 1832 tests; exit 0                                                                              |
| Targeted: `src/features/dashboard`, `src/features/readers`, `src/pages/__tests__/Dashboard.test.tsx` | Pass: 30 files / 322 tests (run before the final barrel export fix; `test:full` covers it)                                                                 |
| `npm run design-audit`                                                                               | No findings in touched files; the workspace total of 276 errors and 401 warnings sits in files this story does not touch                                   |
| `npm run design-audit:foundation`                                                                    | Only the pre-existing `/learn/speaking-prompt` mode-chrome finding in `pageChrome.ts`; none from this story                                                |
| `npm run check:commit-message`                                                                       | Run after the commit (gate 21 reads history)                                                                                                               |

## Status

- Commits: one story commit (SHA derived by `npm run epic:close`, not recorded here).
- Landed: `RecommendationStrip` (dashboard feature) on `DashboardWelcome` and `DashboardSections`, below the header CTA. Service `recommendationService.ts`, hook `useRecommendations`, and a dedicated persisted dismissal store in readers. Tests for the component, hook, service, store and the reader-route A32 guard.
- Fix pass (review REJECTED, F-S5/F-S7): the strip imports `RECOMMENDATION_LIMIT` and `useRecommendations` from `features/readers/hooks` and the dismiss store from `features/readers/stores`, never the readers barrel (which re-exports the route page). The heading focus ring reads `--width-focus` and `--focus-ring`; the outline offset has no spine token yet, so it stays at the 0 default.
- Store choice: a dedicated `recommendationDismissStore`, not a slice of `readingStore`. The reader store persists only its coachmark flag, and a dismissal is a different concern with its own key (`pinyinpal.reader.recommendations.dismissed`).
- Data: the recommendation payload is `{ passageId, reason }` only, so the hook joins it with `GET /v1/readers/passages` for titles and HSK level. An id missing from the passage list is dropped.
- Deviations from the Rules, recorded:
  - No `TextLink`. The title link is the spine `Card`'s own `href` anchor, which is the card destination path the spine component supports. A `TextLink` cannot sit inside the Card title (a string prop). The Card's `href` is a full-document navigation, not a router `Link`.
  - HSK level rides on the Card `badge` prop, which renders a spine `Badge`.
- Dismissal focus: after a dismissal, focus moves to the card that takes the dismissed slot. For the last card in the list, focus moves to the previous card. When no card remains, focus moves to the section heading, which stays rendered as the focus target (no cards, no copy).
- Not done / limitations: the reader route guard renders `ReadersPage` against a 500 detail response, so it asserts no recommendation request and no heading, not the full reader DOM.
