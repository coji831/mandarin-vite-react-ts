---
purpose: "Story 33-7 — ErrorCaptureConsentBanner shared presentational component (spine Alert + Button row), registry mirror for Alert, AppLayout host while undecided"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 33-7: Consent Banner Surface & AppLayout Host

**Status:** completed

## Requirement

**As a** user, **I want** an explicit Allow / No thanks consent banner shown once until I choose,
**so that** error capture stays default-deny and my choice is recorded locally.

### Acceptance criteria

- [x] New shared presentational `ErrorCaptureConsentBanner`
      (`apps/frontend/src/shared/components/ErrorCaptureConsentBanner/ErrorCaptureConsentBanner.tsx`),
      props `{ onAllow, onDecline }`: spine `Alert` (tone `info`, title + body only) then a sibling
      action row (`flex flex-wrap gap-sm`) with shared `Button` "Allow error reports"
      `variant="primary"` and "No thanks" `variant="ghost"`, both `size="md"`; exported from
      `shared/components/index.tsx`. _Verify: `ErrorCaptureConsentBanner.test.tsx`._
- [x] Copy: title "Help improve PinyinPal"; body "Share anonymous crash details (error type, page,
      request ID) so we can fix problems faster. No account details or text you type are ever
      included."; no `onDismiss`, no Alert `action`. _Verify: unit test._
- [x] Story `ErrorCaptureConsentBanner.stories.tsx` (`Default` <-> `default`, `Edge` <-> `edge`,
      `fn()` handlers), registry row `states: ["default", "edge"]`; new `Alert` mirror row
      (`states: ["variant-catalog"]`) + `shared/components/Alert/Alert.stories.tsx`. _Verify:
      `npm run check:registry-stories`, `npm run test-storybook --workspace=@mandarin/frontend`._
- [x] Host in `shared/layouts/AppLayout.tsx`: renders the banner between `AppTopBar` and
      `<main className="app-content">` only while consent is `undecided`; `onAllow`/`onDecline` write
      the choice via `errorCaptureConsent.ts`; storage throw -> treated as denied, banner unmounts;
      existing `AppLayout` tests/stories seed `mandarin:error-capture-consent:v1 = "denied"`.
      _Verify: updated `AppLayout.test.tsx`._

### Rules

- Closed-set states only (D-1): `["default", "edge"]` — consent granted/denied are host states
  proven in `AppLayout` tests, not component story exports.
- Buttons sit in a sibling row below the `Alert`, not inside `Alert` children (D-2: `Alert` wraps
  children in `<p>`); no `action`, no `onDismiss`, no hidden dismiss.
- Presentational only: no storage read, no hooks, no capture logic (D-5); no new CSS file or token —
  existing utilities (`flex-col gap-sm p-md shrink-0`, `flex flex-wrap gap-sm`); `Alert` imported
  directly from `@coji831/spine-react`, never via the barrel (D-6).
- Guest and authenticated identical; the banner adds no heading role (`Alert`'s title is a `<p>`).
- "Allow error reports" is `variant="primary"` (User Preview Gate adoption).

## Verification

| Command                                                                                                                        | Result                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npx prettier --write <touched files>`; `npm run format:check:changed`                                                         | Pass — all changed files formatted                                                                                                        |
| `npm run lint`                                                                                                                 | Pass — 0 errors (30 pre-existing frontend warnings; none in new files)                                                                    |
| `npm run lint:css --workspace=@mandarin/frontend`                                                                              | Pass — 0 errors (6 pre-existing warnings in `SandhiDrill.css`; no CSS touched)                                                            |
| `npm run build`                                                                                                                | Pass — workspace builds: frontend `tsc -b && vite build`, backend `tsc -p tsconfig.build.json`, shared-utils                              |
| `cd apps/frontend && npx vitest run src/shared/components/ErrorCaptureConsentBanner src/shared/layouts --project='!storybook'` | Pass — 3 files / 26 tests (re-measured 2026-12-18)                                                                                        |
| `npm test` (changed)                                                                                                           | Pass — frontend 97 files / 650 tests; shared-constants 6 files / 44 tests; shared-utils 3 files / 82 tests; backend no changed test files |
| `npm run check:registry-stories`                                                                                               | Pass — 49 entries (42 shared family: 24 local + 18 spine); `ErrorCaptureConsentBanner` `default, edge`; `Alert` `variant-catalog`         |
| `npm run check:page-inventory`                                                                                                 | Pass — 23 entries (21 conforming, 2 pre-existing divergences; no page row added)                                                          |
| `npm run check:closure`                                                                                                        | Pass — 0 genuinely dangling custom properties (no CSS touched)                                                                            |
| `npm run check:module-boundaries`                                                                                              | Pass — 0 violations, naming guard clean                                                                                                   |
| `npm run check:doc-links`                                                                                                      | Pass — spine canary re-pinned (135 direct spine imports · 25 local exports · 49 registry entries)                                         |
| `npm run test-storybook --workspace=@mandarin/frontend`                                                                        | Pass — 43 files / 168 tests (hard axe a11y gate included)                                                                                 |
| `npm run design-audit:foundation`                                                                                              | Pass — 0 foundation findings                                                                                                              |
| `npm run design:lint`                                                                                                          | Pass — 0 errors, 0 warnings                                                                                                               |
| `npm run design-audit`                                                                                                         | Pinned baseline 271 errors / 391 warnings (gate 9 parked, known-red); 0 findings in touched files                                         |

## Status

- Commits: `feat(story-33-7): consent banner surface and app layout host` — new
  `shared/components/ErrorCaptureConsentBanner/{ErrorCaptureConsentBanner.tsx,.stories.tsx,__tests__/ErrorCaptureConsentBanner.test.tsx}`,
  new `shared/components/Alert/Alert.stories.tsx` (spine `Alert` mirror story, all five tones),
  `shared/components/index.tsx` (barrel export + props type), `.github/component-registry.json`
  (`ErrorCaptureConsentBanner` + `Alert` rows; spine-count prose 17 -> 18),
  `shared/layouts/AppLayout.tsx` (consent host in local state: banner between `AppTopBar` and
  `<main>` while `undecided`, Allow/No thanks persist via `errorCaptureConsent.ts`),
  `shared/layouts/__tests__/AppLayout.test.tsx` (denied seed + banner host tests),
  `shared/layouts/__tests__/AppLayout.guest.integration.test.tsx` (denied seed),
  `shared/layouts/AppLayout.stories.tsx` (meta `beforeEach` denied seed + cleanup; the stories/tests
  seed the consent key), `docs/guides/design/spine-usage.md` (spine canary + barrel counts + `Alert`
  table row). The shared `.storybook/decorators/withAppLayout.tsx` is unchanged from `origin/main`
  after the code-review fix (the dead `withAppLayoutBeforeEach` helper was dropped; `AppLayout.stories.tsx`
  keeps its own local `beforeEach` seed).
- Not done / limitations: the backend `POST /api/v1/client-errors` endpoint lands in 33-8 and the
  docs truth pass in 33-9. Consent `granted`/`denied` are host states (banner absent) proven in
  `AppLayout` tests, not component story exports (UIUX D-1). A storage write throw unmounts the
  banner without crashing but cannot persist the choice — capture remains default-deny because
  `getConsentStatus()` still reads `undecided`/`denied` at event time. `npm run design-audit` full
  run remains the pinned known-red baseline (gate 9 parked); 0 findings in touched files.
