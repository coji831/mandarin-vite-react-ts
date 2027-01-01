# Story 56-7: Today speaking card (frontend)

**Status:** planned

## Requirement

**As a** signed-in learner with everyday focus, **I want** my speaking minutes on Today, **so that** I see the gap
before I start.

Depends on 56-1. Carried from epic 51.

### Acceptance criteria

- [ ] Where "Practise speaking" shows in the everyday plan view, a card reads "Speaking this week: N of T minutes".
- [ ] While the status is loading or failed, only the button shows.
- [ ] `today-done`, `today-hsk`, offline and guest Today are unchanged.

### Screens (UI stories only; omit otherwise)

| Screen           | Frame            | Controls (variant · text → target)       | States                     | Value sources             |
| ---------------- | ---------------- | ---------------------------------------- | -------------------------- | ------------------------- |
| `today-everyday` | `today-everyday` | secondary · Practise speaking → `/speak` | loading and error: no card | `GET /v1/speaking/status` |

### Rules

- `features/today/components/TodayView.tsx`; the note and carry-failed views still draw Start as the last control.
- Drop the `textDiffers` entry on `today-everyday` in `apps/frontend/e2e/screens.e2e.mjs`.

## Verification

| Command                                              | Result  |
| ---------------------------------------------------- | ------- |
| `npm test`                                           | not run |
| `npm run e2e:screens --workspace=@mandarin/frontend` | not run |

## Status

- Commits: none yet
- Not done / limitations: none yet
