---
purpose: "Epic 50 plan: five tabs, new addresses, top menu, shared sheet and the screen check"
status: active
last-verified: 2026-12-26
type: epic
---

# Epic 50: Shell

**Status:** planned (awaiting plan review)

## Goal

Put the five tabs and the new addresses in place, around today's pages, so later epics rebuild one area at a time
without moving anything again.

## Scope

**In:** tabs (bottom bar on a phone, left rail on desktop), the route table and redirects, the top menu, a shared
sheet, links that keep every page reachable, and the screen check.

**Out:** new page content and layouts (epics 51 to 57), the feedback entry in the menu (57), the word sheet (51), the
lexical hub sheet (stays until 54).

### What each tab shows until its epic

| Tab      | Address     | Shows now                                                  | Rebuilt in |
| -------- | ----------- | ---------------------------------------------------------- | ---------- |
| Today    | `/`         | the dashboard                                              | 51         |
| Read     | `/read`     | the readers list                                           | 54         |
| Speak    | `/speak`    | the speaking page                                          | 56         |
| HSK      | `/hsk`      | exam prep, with links to writing, quiz and the path bridge | 55         |
| Progress | `/progress` | the progress page                                          | 53         |

## Seam contracts

- **Route table** — `apps/frontend/src/shared/constants/paths.ts` — every epic imports addresses from it.
- **Tabs and hidden screens** — one list read by both bars and by `pageChrome.ts` — 51 to 57 add to it.
- **Sheet** — a shared component: bottom sheet on a phone, side panel on desktop — 51, 54, 56, 57.
- **Screen check** — `apps/frontend/e2e/screens.e2e.mjs`, fed by a list of screen id, address and state — every
  later epic adds its screens.

### Route table

Each old address redirects to the new one and keeps its parameters and query.

| New                                                      | Old                                                                                                   |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `/`                                                      | `/dashboard`                                                                                          |
| `/start`                                                 | `/learn/goal-router`                                                                                  |
| `/start/tone`                                            | `/learn/tone-gate`                                                                                    |
| `/session`                                               | `/practices`, `/practices/review`, `/learn/review`                                                    |
| `/test/quiz`                                             | `/practices/quiz`, `/learn/quiz`                                                                      |
| `/test/mock`                                             | `/learn/exam-prep/mock`                                                                               |
| `/test/results`                                          | `/learn/exam-prep/results`                                                                            |
| `/read`, `/read/:passageId`                              | `/learn/readers`, `/learn/readers/:passageId`                                                         |
| `/read/made-for-you`                                     | `/learn/made-for-you`                                                                                 |
| `/speak`                                                 | `/learn/speaking`                                                                                     |
| `/speak/prompt`                                          | `/learn/speaking-prompt`                                                                              |
| `/hsk`                                                   | `/learn/exam-prep`                                                                                    |
| `/hsk/bridge`                                            | `/learn/bridge/transition`                                                                            |
| `/write`                                                 | `/learn/writing-practice`                                                                             |
| `/library/radicals`, `/library/grammar`                  | `/learn/radicals`, `/learn/grammar`                                                                   |
| `/library/sounds`                                        | `/learn/phonetic-clusters`                                                                            |
| `/library/idioms`                                        | `/learn/chengyu`                                                                                      |
| `/library/foundations`, `/library/foundations/reference` | `/learn/foundations`, `/learn/foundations/reference`, `/learn`, `/learn/basic`, `/learn/flashcards/*` |
| `/assistant`                                             | `/learn/assistant`                                                                                    |

Unchanged: `/progress`, `/library`, `/settings`, `/profile` (moves in 57), `/auth/*`, `/admin/telemetry`, not found.

## Stories

| #    | Story                                                       | Status    | Commit |
| ---- | ----------------------------------------------------------- | --------- | ------ |
| 50-1 | [Addresses and redirects](story-50-1-routes.md)             | completed | —      |
| 50-2 | [Five tabs](story-50-2-tabs.md)                             | completed | —      |
| 50-3 | [Sheet and top menu](story-50-3-menu.md)                    | completed | —      |
| 50-4 | [Every page stays reachable](story-50-4-links.md)           | completed | —      |
| 50-5 | [Screen check and review stops](story-50-5-screen-check.md) | completed | —      |

## Acceptance criteria

- [ ] Every old address in the route table lands on its new one (test over the table).
- [ ] The five tabs show in the order Today, Read, Speak, HSK, Progress, at phone and desktop widths.
- [ ] No page that exists today is unreachable by links (test).
- [ ] The screen check passes for `menu`, `menu-guest`, `notfound` and the tabs, at 320 px, 360 px and desktop.

## Deferrals

- Feedback in the top menu -> epic 57.
- Lexical hub sheet removal -> epic 54.

## Launch preconditions

None: no data or environment change.

## Decisions

- **Local bottom bar and sheet, 2026-12-26** — spine has neither ([spine#2](https://github.com/coji831/spine/issues/2),
  [spine#3](https://github.com/coji831/spine/issues/3)); the owner's rule is to build locally, registered, until
  spine ships them.
- **Proposed: an address moves now, its page is rebuilt later** — awaiting plan review.
- **Proposed: the practices hub page is removed** — its review goes to `/session`, its quiz is linked from HSK.

## Design note (UI epics only)

Screens: [`wireframes.html`](../../design/ui-redesign/wireframes.html) `#menu`, `#menu-guest`, `#notfound`, and the
tabs on `#today-everyday`.

| Component  | Source                                                      | States                                            |
| ---------- | ----------------------------------------------------------- | ------------------------------------------------- |
| Left rail  | `SideNav`, five items, no Learn group                       | default, hover, focus-visible, current, collapsed |
| Bottom bar | new shared `BottomNav` (registry entry and stories)         | default, focus-visible, current                   |
| Sheet      | new shared `Sheet`, built on the existing `Modal` behaviour | closed, open, long content, focus trapped         |
| Top bar    | `AppTopBar` with a Menu button                              | signed in, guest, recessed                        |
| Not found  | `NotFoundPage`                                              | default                                           |

Targets are at least 44 px. The bottom bar never covers content or a focused control. Current tab is marked by more
than colour. Run the accessibility review before building 50-2 and 50-3.

**Tabs are hidden on:** `/start`, `/start/tone`, a running `/session`, `/test/quiz` with a type, `/test/mock`,
`/test/results`, `/speak/prompt` and `/auth/*`.
