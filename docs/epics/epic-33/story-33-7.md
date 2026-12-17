---
purpose: "Story 33-7 — ErrorCaptureConsentBanner shared presentational component (spine Alert + Button row), registry mirror for Alert, AppLayout host while undecided"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-7: Consent Banner Surface & AppLayout Host

**Status:** planned

## Requirement

**As a** user, **I want** an explicit Allow / No thanks consent banner shown once until I choose,
**so that** error capture stays default-deny and my choice is recorded locally.

### Acceptance criteria

- [ ] New shared presentational `ErrorCaptureConsentBanner`
      (`apps/frontend/src/shared/components/ErrorCaptureConsentBanner/ErrorCaptureConsentBanner.tsx`),
      props `{ onAllow, onDecline }`: spine `Alert` (tone `info`, title + body only) then a sibling
      action row (`flex flex-wrap gap-sm`) with shared `Button` "Allow error reports"
      `variant="primary"` and "No thanks" `variant="ghost"`, both `size="md"`; exported from
      `shared/components/index.tsx`. _Verify: `ErrorCaptureConsentBanner.test.tsx`._
- [ ] Copy: title "Help improve PinyinPal"; body "Share anonymous crash details (error type, page,
      request ID) so we can fix problems faster. No account details or text you type are ever
      included."; no `onDismiss`, no Alert `action`. _Verify: unit test._
- [ ] Story `ErrorCaptureConsentBanner.stories.tsx` (`Default` <-> `default`, `Edge` <-> `edge`,
      `fn()` handlers), registry row `states: ["default", "edge"]`; new `Alert` mirror row
      (`states: ["variant-catalog"]`) + `shared/components/Alert/Alert.stories.tsx`. _Verify:
      `npm run check:registry-stories`, `npm run test-storybook --workspace=@mandarin/frontend`._
- [ ] Host in `shared/layouts/AppLayout.tsx`: renders the banner between `AppTopBar` and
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

| Command                                                 | Result       |
| ------------------------------------------------------- | ------------ |
| `npm run lint`                                          | TBD at close |
| `npm test` (changed)                                    | TBD at close |
| `npm run check:registry-stories`                        | TBD at close |
| `npm run test-storybook --workspace=@mandarin/frontend` | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: capture consent logic and `ErrorScreen` props land in 33-6; the
  `AppLayout` copy/story seeds are an implementation detail updated in this story.
