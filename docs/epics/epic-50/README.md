---
purpose: "Epic 50 plan: five tabs, new addresses, top menu, shared sheet and the screen check"
status: in-progress
last-verified: 2026-12-27
type: epic
---

# Epic 50: Shell

**Status:** in-progress (close recorded at `460d8411`; not to be merged before the owner's outside audit)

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

Run 2026-12-27 on branch `epic-50-five-tab-shell`, HEAD `460d8411`, base `origin/main` `083966ab`. Gate 11 and 12
audits were done at `71a54366`; `460d8411` changes only `package.json` and `package-lock.json`.

- **Node.** The local Node was v20.19.4 while `package.json` asks for 24 or later, and the first close run
  (`71a54366`) used it. The installer log shows Node 26.15.1 installed at 01:00 on 2026-12-27. The results below come
  from a rerun on Node 24.22.3, put first on `PATH` for that run only.
- **`460d8411` did not go through code review.** It declares `tsx` at the root, which fixes gate 19. Side effect: the
  root `esbuild` moved from 0.27.2 to 0.28.2 and the lock file was regenerated.

| #   | Gate                     | Command                                                            | Result                                                                                                  |
| --- | ------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 1   | Format                   | `npm run format:check`                                             | PASS                                                                                                    |
| 2   | Lint                     | `npm run lint`                                                     | PASS: 0 errors, 32 warnings                                                                             |
| 3   | CSS lint                 | `npm run lint:css --workspace=@mandarin/frontend`                  | PASS: 0 errors, 6 warnings                                                                              |
| 4   | Type-check and build     | `npm run build`                                                    | PASS                                                                                                    |
| 5   | Tests, changed scope     | `npm test`                                                         | PASS: no changed app files (docs-only tree); package suites ran                                         |
| 6   | Full tests               | `npm run test:full`                                                | PASS: backend 360 files / 3682 tests, frontend 305 / 2475, shared-utils 1 / 16                          |
| 7   | Story tests and ledgers  | `test-storybook`, registry, module boundaries, page inventory      | PASS: 68 files / 296 tests; inventory 29 of 29 conform                                                  |
| 8   | Design lint              | `npm run design:lint`                                              | PASS                                                                                                    |
| 9   | Design audit (parked)    | `npm run design-audit:foundation`; `npm run design-audit`          | Foundation PASS; full audit red, KF-006: 277 errors, 406 warnings                                       |
| 10  | Backend type-check       | `npm run typecheck --workspace=@mandarin/backend`                  | PASS                                                                                                    |
| 11  | Frontend audit skill     | `.claude/skills/frontend-audit/SKILL.md`                           | PASS: 0 high, 1 medium, 5 low (below)                                                                   |
| 12  | Backend audit skill      | `.claude/skills/backend-audit/SKILL.md`                            | PASS: 0 findings (below)                                                                                |
| 13  | Docs, AC and truth-check | `npm run check:system-map`; `npm run check:doc-links`              | PASS: 125 links pinned, 0 new, 0 stale                                                                  |
| 14  | Design parity            | `npm run check:design-parity`                                      | PASS                                                                                                    |
| 15  | Name discipline          | `npm run check:spine-parity`                                       | PASS                                                                                                    |
| 16  | Class catalog            | `npm run check:class-catalog`                                      | PASS                                                                                                    |
| 17  | Rule surface budget      | `npm run check:load`                                               | PASS                                                                                                    |
| 18  | Solar parity             | `npm run check:solar-parity`                                       | PASS                                                                                                    |
| 19  | Content seed validation  | `validate:radical-content`, `:grammar-content`, `:chengyu-content` | PASS, all three: 55 idioms, 153 grammar patterns, radicals clean (fixed by `460d8411`)                  |
| 20  | Custom-property closure  | `npm run check:closure`                                            | PASS                                                                                                    |
| 21  | Commit message           | `npm run check:commit-message`                                     | PASS: 9 checked, 0 findings                                                                             |
| 22  | Parity                   | `npm run test:parity`                                              | PASS: 8 tests in each of backend and frontend                                                           |
| 23  | Env template             | `npm run check:env-template`                                       | PASS                                                                                                    |
| -   | End to end               | `npm run e2e`                                                      | PASS: four scripts, screen check included, against a fresh server on port 5207 (note below)             |
| -   | Epic close check         | `npm run epic:close -- --check`                                    | **FAIL: 11 findings, all on epics 37 to 48** (missing owner-ack lines; epic 40 gate 11 row); none on 50 |

**End to end.** A Vite server left over from before this rerun still held port 5197, the screen check's own port, so the
first `npm run e2e` of the rerun passed against that server. The row records the repeat with
`E2E_BASE_URL=http://localhost:5207` and a server started for it.

KF-010 did not reproduce in either run. The claim that it passes alone has no log.

### Frontend audit (gate 11)

Scope: the frontend files changed from `origin/main`. Machine gates as in the table; screenshots from the screen
check were looked at. No backend ran, so loaded data states were not seen.

| Severity | Finding                                                                                                                                | Origin         |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Medium   | "Back to quizzes" in the cloze, dictation, sentence-building and tone-judgment empty states does nothing: no caller passes `onExit`    | before 50      |
| Low      | `HubSheet.css:15` adds `ease-out` after `var(--transition-normal)`, which already holds one, so the `animation` declaration is invalid | before 50      |
| Low      | Comments still say "sidebar" or "Learn group" (`LearnLayout.stories.tsx`, `searchParams.ts`)                                           | left by 50     |
| Low      | `TopNav` has no consumer and is still present                                                                                          | before 50      |
| Low      | `/speak` is a tab root with a Focus archetype, so the desktop rail shows icons only there                                              | archetype kept |
| Low      | With no backend the Speak error state has no `h1` and shows the raw message "not signed in"                                            | before 50      |

### Backend audit (gate 12)

The branch changes one non-test backend file, `shared/docs/openapi.yaml` (the example value of a route field), and
the route strings in two tests. No controller, service, repository, schema or DI change, so areas 1 to 8 have no
changed code. Area 9: the example names a route that exists (`/speak`). 0 findings.

### Surfaces

| Surface                                   | Outcome                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------ |
| `docs/architecture.md`                    | verified current (34 backend modules counted; tabs, routes, redirects)                     |
| `README.md`, `apps/*/README.md`           | verified current                                                                           |
| `docs/knowledge-base/`, `docs/guides/`    | fixed the URL search-param guide and the ADR-013 overlay row; no new article extracted yet |
| `docs/coverage.md`, `docs/README.md`      | regenerated                                                                                |
| Epic and story docs                       | story commits filled; epic AC ticked from the gate 6 and e2e runs                          |
| `.claude/rules/` (`quiz-architecture.md`) | verified current                                                                           |
| `docs/planning/epics-50-58.md`            | carry-forward added                                                                        |
| `docs/planning/epics/epic-50.md`          | not edited: `epic-status` stays `planned` until the owner has audited                      |

### For the auditor

After the outside audit (2026-12-27), compared by laying the wireframe over the app: Menu sits on the title row, the
bottom tabs are text only, the sheet shows Close, the not-found page is title and button, Sign out wording is
correct, only Fast Casual learners see the study-path switch and a standard learner's gate page has a heading. The two Library pages that cut off content at 320 px
(sounds, foundations reference) are fixed, as are the reference tabs, which printed icon names.

Differences from the plan or the wireframe, none signed off:

- Sign out and Profile moved to Settings; the wireframe's note assumed Sign out was already there.
- The not-found page now follows the wireframe: Today is current and there is no Menu. An unknown address under a
  tab (`/read/a/b`) keeps that tab current, as story 50-2 says.
- The sheet's "Close" text is a style workaround on spine's icon button; a spine issue is still to be logged.
- The menu has no Feedback entry (epic 57).
- Some pages are three taps away through the menu; story 50-4's requirement says one or two.
- The screen check runs with no backend and a stubbed signed-in session, so a "Your session ended" banner can show
  behind the signed-in menu. Tab screens are compared for the shell only.
- Review history: rejected twice, fixed in `b2373c65` and `71a54366`, then approved. Open lows: the quiz id list and
  `StrategyType` are kept separately; KF-010 "passes alone" has no log. `460d8411` came after that review.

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
