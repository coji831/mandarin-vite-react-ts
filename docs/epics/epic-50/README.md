---
purpose: "Epic 50 plan: five tabs, new addresses, top menu, shared sheet and the screen check"
status: completed
last-verified: 2026-12-27
type: epic
---

# Epic 50: Shell

**Status:** completed (closed 2026-12-27, after the outside audit; merged in #104)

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

| #    | Story                                                       | Status    | Commit     |
| ---- | ----------------------------------------------------------- | --------- | ---------- |
| 50-1 | [Addresses and redirects](story-50-1-routes.md)             | completed | `04fe0c64` |
| 50-2 | [Five tabs](story-50-2-tabs.md)                             | completed | `e064cbc7` |
| 50-3 | [Sheet and top menu](story-50-3-menu.md)                    | completed | `b540d947` |
| 50-4 | [Every page stays reachable](story-50-4-links.md)           | completed | `32946b72` |
| 50-5 | [Screen check and review stops](story-50-5-screen-check.md) | completed | `67d91738` |

## Acceptance criteria

- [x] Every old address in the route table lands on its new one (test over the table).
- [x] The five tabs show in the order Today, Read, Speak, HSK, Progress, at phone and desktop widths.
- [x] No page that exists today is unreachable by links (test).
- [x] The screen check passes for `menu`, `menu-guest`, `notfound` and the tabs, at 320 px, 360 px and desktop.

## Deferrals

- Feedback in the top menu -> epic 57.
- Lexical hub sheet removal -> epic 54.

## Verification (at close)

Closed 2026-12-27, on the owner's instruction, at `main` `578cbe05`, on Node 24.22.3. It replaces the record taken at
`460d8411`, before the outside audit. The audit fixes (`4bbe7dd3`, `3277585f`, `33826f35`) and the check and gate
changes merged with them had no separate code review; CI passed on `578cbe05`. Gate numbers follow the table as
folded on 2026-12-27.

| #   | Gate                    | Command                                                       | Result                                                                                |
| --- | ----------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1   | Format                  | `npm run format:check`                                        | PASS                                                                                  |
| 2   | Lint                    | `npm run lint`                                                | PASS: 0 errors, 33 warnings                                                           |
| 3   | CSS lint                | `npm run lint:css --workspace=@mandarin/frontend`             | PASS                                                                                  |
| 4   | Type-check and build    | `npm run build`                                               | PASS                                                                                  |
| 6   | Full tests, parity      | `npm run test:full`; `npm run test:parity`                    | PASS: backend 360 files / 3682 tests, frontend 305 / 2477, shared-utils 1 / 16; 8+8   |
| 7   | Story tests and ledgers | `test-storybook`, registry, module boundaries, page inventory | PASS: 68 files / 296 tests                                                            |
| 9   | Design audit (parked)   | `npm run design-audit:foundation`; `npm run design-audit`     | Foundation PASS; full audit red, KF-006: 278 errors, 406 warnings (277 at `460d8411`) |
| 10  | Backend type-check      | `npm run typecheck --workspace=@mandarin/backend`             | PASS                                                                                  |
| 11  | Frontend audit skill    | `.claude/skills/frontend-audit/SKILL.md`                      | PASS: 0 high, 1 medium, 9 low (below)                                                 |
| 12  | Backend audit skill     | `.claude/skills/backend-audit/SKILL.md`                       | PASS: no backend file changed since `460d8411`                                        |
| 13  | Docs, contracts, AC     | `npm run check`                                               | PASS: 13 of 13                                                                        |
| 21  | Commit message          | `npm run check:commit-message`                                | PASS                                                                                  |
| 24  | Screens                 | `npm run e2e:screens`, run as part of `npm run e2e`           | PASS: all four e2e scripts, on a server started for them                              |
| -   | Epic close check        | `npm run epic:close`                                          | FAIL: 11 findings, all on epics 37 to 48; none on 50                                  |

**Not verified:** a screen reader, and the study-path gate as a Fast Casual learner on the running app. The owner
closed the epic knowing this.

### Differences from the wireframe

| Screen                     | Difference                                           | Class | Action          |
| -------------------------- | ---------------------------------------------------- | ----- | --------------- |
| `menu`, `menu-guest`       | No Feedback entry                                    | won't | Epic 57         |
| `menu`, `menu-guest`       | "Close" is a style workaround on spine's icon button | spine | coji831/spine#8 |
| Settings, Profile, library | The Menu is on its own row; the wireframe has Back   | won't | Epic 57         |
| Reader                     | The same                                             | won't | Epic 54         |
| `/speak` with no backend   | The error state has no title beside the Menu         | won't | Epic 56         |
| Tab pages                  | Page contents differ                                 | won't | Epics 51 to 56  |

No must or should is open. Fonts and title sizes differ from the drawings; spine decides the look
([roadmap](../../planning/epics-50-58.md#screen-map)).

**Open against the plan, not the wireframe:** some pages are three taps away through the menu, while story 50-4 says one
or two. Not signed off.

### Frontend audit (gate 11)

The audit at `71a54366` found the six items below marked "earlier". This run covered the source changed since
`460d8411`, with the screen images; no screen reader.

| Severity | Finding                                                                                            | Origin      |
| -------- | -------------------------------------------------------------------------------------------------- | ----------- |
| Medium   | "Back to quizzes" in four quiz empty states does nothing                                           | earlier     |
| Low      | `HubSheet.css:15` has an invalid `animation` declaration                                           | earlier     |
| Low      | Comments still say "sidebar" or "Learn group"                                                      | earlier     |
| Low      | `TopNav` has no consumer and is still present                                                      | earlier     |
| Low      | `/speak` shows the desktop rail as icons only                                                      | earlier     |
| Low      | With no backend the Speak error state has no `h1` and shows "not signed in"                        | earlier     |
| Low      | On tab screens the Menu's `header` is inside `main`, so those pages have no banner landmark        | audit fixes |
| Low      | `AppTopBar.css` places the Menu by styling `.page-shell` and `.page-header`, which it does not own | audit fixes |
| Low      | Fixed pixel values: 88px title padding, 72px Close width, 52px tab height                          | audit fixes |
| Low      | The guest study-path page says "Sign in" with no sign-in link; the Menu has one                    | audit fixes |

The sheet's shown "Close" and its `closeLabel` are set apart, which spine#8 would remove.

### Surfaces

| Surface                                | Outcome                                                                     |
| -------------------------------------- | --------------------------------------------------------------------------- |
| `docs/architecture.md`                 | verified current                                                            |
| `DESIGN.md`, component registry        | updated the `AppTopBar` description                                         |
| `README.md`, `apps/*/README.md`        | not changed since the earlier close                                         |
| `docs/knowledge-base/`, `docs/guides/` | no new article                                                              |
| `docs/coverage.md`, `docs/README.md`   | regenerated                                                                 |
| Epic and story docs                    | this record; `epic-50.md` marked completed                                  |
| `.claude/rules/`                       | `uiux-design-protocol.md` and `agent-instructions.md` changed with #104-106 |
| `docs/planning/epics-50-58.md`         | carry-forward added                                                         |

## Launch preconditions

None: no data or environment change.

## Decisions

- **Local bottom bar and sheet, 2026-12-26** — spine has neither ([spine#2](https://github.com/coji831/spine/issues/2),
  [spine#3](https://github.com/coji831/spine/issues/3)); the owner's rule is to build locally, registered, until
  spine ships them.
- **An address moves now, its page is rebuilt later, 2026-12-26** — proposed in the plan; accepted by the owner's
  instruction to build the epic.
- **The practices hub page is removed, 2026-12-26** — its review goes to `/session`, its quiz is linked from HSK.
  Proposed in the plan; accepted the same way.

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
