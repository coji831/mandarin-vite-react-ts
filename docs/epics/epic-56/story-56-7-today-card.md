# Story 56-7: Today speaking card (frontend)

**Status:** completed

## Requirement

**As a** signed-in learner with everyday focus, **I want** my speaking minutes on Today, **so that** I see the gap
before I start.

Depends on 56-1. Carried from epic 51.

### Acceptance criteria

- [x] Where "Practise speaking" shows in the everyday plan view, a card reads "Speaking this week: N of T minutes".
- [x] While the status is loading or failed, only the button shows.
- [x] `today-done`, `today-hsk`, offline and guest Today are unchanged.

### Screens (UI stories only; omit otherwise)

| Screen           | Frame            | Controls (variant · text → target)       | States                     | Value sources             |
| ---------------- | ---------------- | ---------------------------------------- | -------------------------- | ------------------------- |
| `today-everyday` | `today-everyday` | secondary · Practise speaking → `/speak` | loading and error: no card | `GET /v1/speaking/status` |

### Rules

- `features/today/components/TodayView.tsx`; the note and carry-failed views still draw Start as the last control.
- Drop the `textDiffers` entry on `today-everyday` in `apps/frontend/e2e/screens.e2e.mjs`.

## Verification

| Command                                                                                    | Result                                                   |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `npm run story:check` (lint, typecheck, changed tests)                                     | passed                                                   |
| `npm run test:full`, `npm test`                                                            | passed                                                   |
| `npm run format:check`, `lint:css`, `npm run build`, `npm run check`                       | passed                                                   |
| `check:registry-stories`, `module-boundaries`, `page-inventory`, `design-audit:foundation` | passed                                                   |
| `npm run smoke`                                                                            | passed (cold and warm)                                   |
| `EPIC=56 npm run e2e:screens --workspace=@mandarin/frontend`                               | passed, all screens (`E2E_BASE_URL` on the running Vite) |

## Status

- Commits: one story commit
- Landed: the everyday plan view draws "Speaking this week: N of T minutes" and "Practise speaking" in one card, from
  `GET /v1/speaking/status`. While it loads or when it fails, only the button shows. The status is read only where the
  block shows.
- Screen check: the `textDiffers` entry on `today-everyday` is removed.
- Not done / limitations: the card against the real app with logged minutes is checked at epic close.
