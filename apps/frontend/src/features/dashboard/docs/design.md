---
purpose: Design spec for the Dashboard demo (overview) — guest + authenticated landing
status: active
last-verified: 2026-12-27
type: design
---

# Design Spec — Dashboard Demo (North Star)

Source: BM-1 (demo-guest lane) + northstar report (Q4)
archetype: overview # REQUIRED — page-archetypes §1
provenance: source: Vercel precision-minimal — why: airy whitespace, strong type hierarchy, one restrained amber accent, 1px hairlines, shallow neutral elevation

## 1. User flow

- **Signed-in learner (Epic 51 / Story 51-4):** `/` renders `features/today` `TodayView` (the everyday and HSK Today screens). Its loading, error, offline and done states (Story 51-5) are chosen by `resolveTodayScreen` in `features/today/utils/todayScreen.ts`. The phase bullets below for a signed-in learner are no longer mounted on `/`; their components stay in this feature until a cleanup. Guests keep the guest bullet until epic 52.
- **Guest (`DashboardGuest`):** header "Welcome to PinyinPal!" ("Start learning Mandarin — no account needed") with the one primary "Start the Blueprint ▸" → foundations; `ToneDemoCard` ("Hear your tone"; ghost "Practise the four tones" → the four-tones reference step); ghost "Create an account to keep your progress" → register. No daily-plan strip.
- **Authed phase 1 (`DashboardWelcome`):** header "Welcome to PinyinPal!" + streak → primary "Start with Pinyin Basics ▸" → foundations; "Next to read" strip (`RecommendationStrip`, Epic 39 / Story 39-7; below the header CTA, hidden when empty, on error, or dismissed away); `ToneDemoCard`; dashed panel "The Blueprint is seven steps" (honest empty state). No daily-plan strip.
- **Authed phase 2+ (`DashboardSections`):** `PageHeader` (eyebrow = phase title, title "Welcome back", streak description) → primary "Continue: {next step} ▸" → foundations; "Next to read" strip (`RecommendationStrip`, Epic 39 / Story 39-7; hidden when empty, on error, or dismissed away); `ToneDemoCard`; `DailyPlanStrip` (hidden for guests; `fast_casual` shows the audio-first mix from the server bands); resume section "Pick up where you left off" (latest activity row, or honest empty text). No destination tile grid — the rail carries every Learn surface.
- **Edge (phase 4):** same `DashboardSections` shape with the phase-4 title ("Advanced Fluidity") and next step ("chengyu practice"); a phase outside 1–4 falls back to "Self-Directed Study".

## 2. Preview/reward split

The dashboard shows previews only (phase eyebrow, next step, streak, server band percentages, item count). Detail/task lives in the Focus surface — the strip's "Start today's session" opens the existing review entry (`/session`); nothing is worked inline on the dashboard (ui-composition §7 master-detail law).

## 3. States

| State             | Trigger                      | Storybook story                                                                       | Coverage / MSW                                                                                                                                      |
| ----------------- | ---------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading           | auth or phase gate in-flight | — (no DashboardPage story)                                                            | `Dashboard.test.tsx` — `usePhaseGate` mocked `isLoading: true`; skeleton shell `aria-busy="true"` + sr-only `<h1>`                                  |
| Empty (Phase 1)   | authed, phase 1              | —                                                                                     | `Dashboard.test.tsx` — `DashboardWelcome`; no daily-plan strip                                                                                      |
| Default (Phase 2) | authed, phase 2              | —                                                                                     | `Dashboard.test.tsx` — `DashboardSections`                                                                                                          |
| Phase 3           | authed, phase 3              | —                                                                                     | `Dashboard.test.tsx` — `DashboardSections`                                                                                                          |
| Edge (Phase 4)    | authed, phase 4              | —                                                                                     | no dedicated test; `DashboardPage` maps phase 4 to "Advanced Fluidity" / "chengyu practice"                                                         |
| Error             | phase-gate fetch fails (500) | — (`mswHandlers.progression.phaseGateError()` exists in `.storybook/msw-handlers.ts`) | `usePhaseGate` resolves `phaseGate=null` → page **gracefully degrades to the phase-1 welcome** (no crash); inline error+retry is a Phase-B decision |
| Guest             | unauthenticated              | —                                                                                     | `Dashboard.test.tsx` — `DashboardGuest`; no daily-plan strip                                                                                        |

No DashboardPage Storybook story exists. The only dashboard stories are the daily-plan strip's props-based states (`Features/Dashboard/DailyPlanStrip` in `components/DailyPlanStrip.stories.tsx`: Default — populated, Loading, Empty — no track, Gated — tone check required, Error — load failed, Edge — degraded band shortfall). The strip's `hidden` state renders nothing and is covered by `DailyPlanStrip.test.tsx`.

## 4. Component reuse map

Reference archetype `overview` (page-archetypes §1); the page is a single column of shared primitives — no tile grid, and the only feature-local components are `ToneDemoCard` and `DailyPlanStrip`/`DailyPlanStripView`:

| Region           | Component                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page shell       | `PageShell` archetype `overview`, `as="div"` (AppLayout owns `<main>`)                                                                                    |
| Section rhythm   | `PageStack` (size `default`, shared by `DashboardGuest` / `DashboardWelcome` / `DashboardSections`)                                                       |
| Header           | `PageHeader` (title/eyebrow/description + ≤1 primary `Button` top-right)                                                                                  |
| Wedge card       | `ToneDemoCard` — `Box variant="card-elevated"` + `.tone-demo-card` (left accent rule), `h2` + ghost `Button`                                              |
| Daily-plan strip | `DailyPlanStrip` → `DailyPlanStripView` (`Box as="section" variant="card" padding="lg"`, `Badge`, `Chip`, `Button`, `Skeleton`, `Empty`, `Alert`, `Icon`) |
| Resume row       | plain `section[aria-labelledby="dashboard-resume-title"]` + `h2` + `Box variant="card-elevated"` row (icon + text)                                        |
| Welcome panel    | `Box` variant `dashed` `radius="lg"` `padding="2xl"` (phase-1 welcome)                                                                                    |
| Loading          | `Skeleton` (dims = final dims) + sr-only `<h1>`                                                                                                           |

## 5. Token map

| Element        | Tokens                                                                                                                                                                                                    |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header title   | `font-3xl fw-700 tracking-tight text-primary m-0` (PageHeader)                                                                                                                                            |
| Eyebrow        | `font-xs fw-500 text-muted tracking-wide` (PageHeader)                                                                                                                                                    |
| Description    | `font-md text-secondary m-0` (PageHeader)                                                                                                                                                                 |
| Header CTA     | `Button variant="primary"` — spine `.sp-btn-primary` (`--sp-accent-fill` bg, `--sp-accent-fill-ink` text, `--sp-radius-sm`); the page's only primary                                                      |
| Card family    | `Box variant="card-elevated"` (ToneDemoCard, resume row) / `Box variant="card"` (daily-plan strip) — spine `.sp-box-card-elevated` (`--sp-card`, `--sp-hairline`, resting elevation `none` per DESIGN.md) |
| Wedge card     | `Box variant="card-elevated"` + `.tone-demo-card` (`border-left: 3px solid var(--accent-fill)`), `flex-col gap-sm`; title `h2 font-lg fw-600 text-primary m-0`                                            |
| Strip heading  | `h2 font-lg fw-600 text-primary m-0`                                                                                                                                                                      |
| Strip chips    | `Badge variant="primary"` (track) + `Chip variant="surface" size="sm"` (item count, band percentages)                                                                                                     |
| Strip actions  | `Button variant="secondary" size="sm"` (Start today's session, Open the goal router), `Button variant="ghost" size="sm"` (Take the tone gate, Try again); Start disabled while loading                    |
| Error alert    | `Alert tone="error"` + ghost `Button` "Try again"                                                                                                                                                         |
| Welcome panel  | `Box variant="dashed" radius="lg" padding="2xl"` + `flex-col-center gap-md text-center`; title `font-lg fw-600 text-primary m-0`; body `font-sm text-secondary m-0 max-w-480`                             |
| Resume row     | `section` `flex flex-col gap-sm`; heading `h2 font-lg fw-600 text-primary m-0`; row `Box variant="card-elevated"` `flex-center gap-sm font-sm text-secondary`; empty `p font-sm text-tertiary m-0`        |
| Section rhythm | `PageStack default` = `--section-rhythm-md` (32px)                                                                                                                                                        |
| Skeleton       | `Skeleton` — dims equal final content dims (`width="100%" height="88px"`, `variant="card" height="180px"`, `variant="card" height="120px"`; strip loading `height="56px"`)                                |

Amber `--shadow-xp-glow` is XP-completion-only and resting elevation is `none`; `--surface-border-subtle` and `--shadow-elevated-1..3` are retired names (see DESIGN.md Elevation Usage Ladder & Amber Restriction).

## 6. A11y checklist (desktop-only)

- One `<h1>` per variant (PageHeader); the loading shell keeps exactly one sr-only `<h1>` ("Dashboard"); sections use `<h2>`; no skipped levels.
- `focus-visible` ring on every interactive element (spine `.sp-btn:focus-visible` = `outline: var(--sp-width-focus) solid var(--sp-focus-ring)` + 2px offset; WCAG 2.4.11).
- Contrast: `--ink-1/secondary/muted` on `--card` (existing tokens pass AA).
- Touch targets ≥ `--size-touch` (28px) on nav rows, strip actions, CTAs (SC 2.5.8).
- No color-only states: band percentages are text; strip states use text + icon; phase status has text.
- Focus order = visual order (header CTA → wedge → daily-plan strip → resume row).
- **320px reflow EXCLUDED** — mobile out of scope (Phase A decision 4).

## 7. Page anatomy & data-resilient shell

Anatomy (page-anatomy law — there is no page-scoped layout CSS):

| Layer    | Where                                                                                                                                  | Owns                                                                                                                          |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Shell    | `PageShell archetype="overview" as="div"` (`DashboardPage`)                                                                            | overview measure (960px), page gutters; loading adds `role="region"`, `aria-busy="true"` and `aria-label="Loading dashboard"` |
| Rhythm   | `PageStack size="default"` (`DashboardGuest`, `DashboardWelcome`, `DashboardSections`)                                                 | 32px between-section rhythm                                                                                                   |
| Header   | `PageHeader` (each variant)                                                                                                            | the page's single `<h1>` + eyebrow/description + the one primary CTA                                                          |
| Sections | `ToneDemoCard`, `DailyPlanStrip` (`Box as="section"` labelled by its `h2`), resume `section[aria-labelledby="dashboard-resume-title"]` | one focal point per section in a single column                                                                                |

- The page has **no page-level stylesheet**: surfaces come from the shared
  `Box variant="card-elevated"` / `card` / `dashed`, `Skeleton` width/height and
  the `PageHeader` component CSS. The only local CSS in the feature is
  `ToneDemoCard.css`, co-located with its component — the one rule utilities
  cannot express (`.tone-demo-card { border-left: 3px solid var(--accent-fill); }`;
  `frontend-css-styling.instructions.md`: one CSS file per component,
  utility-first).
- Scroll + gutters live in `.app-content` / `PageShell` (which tightens its
  gutters under 480px).
- Skeleton dims = final dims (header bar 88px, card 180px, card 120px; the strip's
  loading card is 56px) — no CLS; the loading shell is `PageShell[aria-busy="true"]`
  with `role="region"` and an `sr-only` `<h1>`.

## 8. AI-codegen inputs

`DESIGN.md` + `globals.css` + `component-registry.json` + `page-inventory.json` + `ui-composition` + the shipped `DashboardPage` (`golden-template` in page-archetypes `overview`) and the props-based `Features/Dashboard/DailyPlanStrip` stories. Storybook MCP is the component source of truth — nothing is invented beyond the shared primitives above.

## 9. Acceptance

- `npm run design-audit` 0 errors; `npm run design:lint` green.
- `npm run check:page-inventory` → `DashboardPage` conforms (states + registry-clean composition).
- `npm run check:registry-stories` green.
- `npm run test-storybook` green; `npm test` (changed scope) green.
- addon-a11y spot-check via `test-storybook` (`a11y.test: "error"` in `.storybook/preview.tsx`) on the dashboard strip stories: 0 critical/serious.
- **User preview gate:** owner approves Dashboard + shell + ReviewView in Storybook before any Phase B.

## Component Tree

```
DashboardPage            — Route container (`pages/dashboard/DashboardPage.tsx`)
  │                        PageShell(overview) + phase gate + guest/auth split
  ├── DashboardGuest     — Guest landing (BM-2 wedge first; no daily-plan strip)
  │     ├── PageHeader + primary "Start the Blueprint"
  │     ├── ToneDemoCard
  │     └── ghost "Create an account to keep your progress"
  ├── DashboardWelcome   — Phase 1 welcome (dashed empty-state focal card)
  │     ├── PageHeader + primary "Start with Pinyin Basics"
  │     ├── RecommendationStrip — "Next to read" (authed; hidden when there is nothing to suggest)
  │     ├── ToneDemoCard
  │     └── Box variant="dashed" ("The Blueprint is seven steps")
  └── DashboardSections  — Authed (phase 2+, overview rhythm via PageStack)
        ├── PageHeader       — eyebrow (phase), title ("Welcome back"), streak, ONE primary CTA
        ├── RecommendationStrip — "Next to read" (Epic 39 / Story 39-7; authed only, never on the reader route)
        ├── ToneDemoCard     — BM-2 wedge ("Hear your tone")
        ├── DailyPlanStrip   — Epic 35 Story 35-8 daily-plan strip (hidden for guests; fast_casual audio-first mix, Epic 38 Story 38-8)
        │     └── DailyPlanStripView — props-based presentational shell (Box card,
        │                              Badge, Chip, Button, Skeleton, Empty, Alert, Icon)
        └── "Pick up where you left off" — section head + resumed activity row (or honest empty)
```

## Daily-plan strip (Epic 35 / Story 35-8, D14)

- **Section:** `<Box as="section" variant="card" padding="lg" aria-labelledby="daily-plan-title">`
  with `h2` "Today's standard plan", track `Badge` ("Standard HSK"), item-count `Chip`, band
  `Chip`s with server percentages as text (writing names the official subset) and a secondary
  "Start today's session" `Button` opening the existing review entry (`/session`; no
  composed review+quiz session route exists yet, so the CTA invents none).
- **States (closed):** `loading` (Skeleton + `aria-busy`, disabled Start), `populated`,
  `no-track` (`activeTrack: null` → `Empty` "Choose your study track" + secondary
  "Open the goal router" → `/start`), `gated` (403 `TONE_GATE_REQUIRED` → `Empty`
  "Pass the tone check to open your study queue" + ghost "Take the tone gate" → `/start/tone`),
  `error` (`Alert tone="error"` + ghost "Try again"), `edge` (`degraded: true` → text note with the
  server band values, never fabricated anchors), `hidden` (guest — not rendered).
- **No `Progress`** (the response carries no completion state), no gradient/glass/glow/emoji, all
  strip actions secondary/ghost so `PageHeader` keeps the only primary CTA.
- **a11y:** section labelled by the `h2`; band percentages are text; loading sets `aria-busy`;
  states use text + icon, never colour alone; `hidden` renders nothing (no DOM when absent).

## Next to read strip (Epic 39 / Story 39-7, A32)

- **Section:** `<section aria-labelledby="recommendation-strip-title">` with `h2` "Next to read"
  and a `PageGrid` card home (`columns={3}`, the card gutter token).
- **Card:** spine `Card` with `href` to `/read/:passageId` (the card's anchor is the
  title link), `supportingText` = the server reason, `badge` = "HSK n". Spine `Card` has no actions
  slot, so the dismiss control is a shared `Button` ghost composed beside the card in the same cell,
  labelled "Dismiss {title}".
- **States:** `loading` (three spine `Skeleton` cards, `aria-busy`), `populated`, `hidden`
  (guest, empty, or any failure: nothing renders, no empty or error copy). After every card is
  dismissed the heading remains as the focus target, with no cards under it.
- **Dismissal:** `useRecommendationDismissStore` (`features/readers/stores/recommendationDismissStore.ts`),
  a dedicated persisted store under `localStorage` key `pinyinpal.reader.recommendations.dismissed`.
  Focus after a dismissal goes to the card that takes its slot, else the previous card, else the heading.
- **Reader route:** not rendered there (A32). Guard test: `features/readers/components/__tests__/ReaderRouteNoStrip.test.tsx`.

## State & Data Flow

Feature stores: none on the page. The strip owns a dedicated persisted dismissal store (see above).
`RecommendationStrip` reads `useRecommendations()` (`features/readers/hooks/useRecommendations.ts`),
which calls `fetchRecommendations()` (`GET /v1/readers/recommendations`, at most three `{ passageId, reason }`)
and `fetchPassages()` (`GET /v1/readers/passages`) to join each id with its title and HSK level.
An id missing from the passage list is dropped; a failure of either request hides the section.

No feature stores (no Zustand/Context here) for the rest of the dashboard. `DashboardPage` reads auth via `useAuth()`
(`features/auth`) and phase via the shared `usePhaseGate` hook (`shared/hooks/usePhaseGate.ts`)
→ `fetchPhaseGate` (`shared/services/phaseGateService.ts`) → `GET /v1/progression/phase-gate`
(`ROUTE_PATTERNS.progressionPhaseGate`); page-level local `useState` only (`streakDays`,
`activities`).

`DailyPlanStrip` reads `useDailyPlan()` (`features/dashboard/hooks/useDailyPlan.ts`), which reads
auth via `useAuth()` and the track via `usePhaseGate()` and calls `fetchStudyQueue()`
(`features/dashboard/services/studyQueueService.ts`) → `GET /v1/study/queue`
(`ROUTE_PATTERNS.studyQueue`; the dashboard calls it with no `limit`, server default 20). The hook
maps 403 `TONE_GATE_REQUIRED` → `gated`, `activeTrack: null` → `no-track`, `fast_casual` → `populated` (server bands, heading "Today's audio-first plan"), guest → `hidden` (no request), any other failure → `error` with
retry, and exposes the server `degraded` flag. No polling or real-time subscriptions.

## Responsive scope

Desktop-first. There is no page-level stylesheet and no tile grid: the dashboard is a single
`PageStack` column. `PageShell` owns the measure (`--page-measure-overview`) and tightens its
gutters under 480px; `PageHeader` wraps below 768px (`PageHeader.css`) and the strip's chip rows
wrap via `flex-wrap`. Sub-320px reflow is still out of scope.

## File Structure

```
features/dashboard/
├── index.ts                     — barrel
├── components/
│   ├── DashboardWelcome.tsx     — Phase 1 welcome (dashed focal card)
│   ├── DashboardGuest.tsx       — Guest landing (BM-2 wedge + register ghost)
│   ├── DashboardSections.tsx    — Phase 2+ (header, wedge, daily-plan strip, resume row)
│   ├── RecommendationStrip.tsx  — "Next to read" strip (Epic 39 / Story 39-7; spine Card + dismiss)
│   ├── RecommendationStrip.css  — heading focus ring
│   ├── DailyPlanStrip.tsx       — daily-plan container (useDailyPlan + navigation)
│   ├── DailyPlanStripView.tsx   — props-based state surface (no hooks/services)
│   ├── DailyPlanStrip.stories.tsx — props-based states: default/loading/empty/gated/error/degraded
│   ├── ToneDemoCard.tsx / .css  — BM-2 wedge card
│   └── __tests__/               — Component + RTL integration tests
├── hooks/
│   ├── useDailyPlan.ts          — daily-plan state machine (loading/populated/no-track/gated/hidden/error)
│   └── __tests__/
├── services/
│   ├── studyQueueService.ts     — GET /v1/study/queue (typed 403 TONE_GATE_REQUIRED marker)
│   └── __tests__/
├── constants/dailyPlan.ts       — pinned strip copy
├── types/dailyPlan.ts           — DailyPlanState union
├── utils/dailyPlan.ts           — server-value band formatting + degraded note
├── __tests__/dailyPlanFixtures.ts — shared StudyQueueResponse fixtures
└── docs/
    └── design.md                — This document
```
