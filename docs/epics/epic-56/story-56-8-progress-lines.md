# Story 56-8: Progress Hear and Say lines (frontend)

**Status:** completed

## Requirement

**As a** signed-in learner, **I want** to see how many words I have heard and said, **so that** speaking shows beside
reading and writing.

Depends on 56-3, 56-6 and 56-7. Last story of the epic.

### Acceptance criteria

- [x] Progress shows "Hear {n}" and "Say {n}" and no "Hear and Say not counted yet" (verify: component tests).
- [x] `EPIC=56 npm run e2e:screens --workspace=@mandarin/frontend` has no Must or Should open.

### Screens (UI stories only; omit otherwise)

| Screen     | Frame      | Controls (variant · text → target) | States                          | Value sources             |
| ---------- | ---------- | ---------------------------------- | ------------------------------- | ------------------------- |
| `progress` | `progress` | unchanged                          | other progress states unchanged | `words.hear`, `words.say` |

### Rules

- `features/progress/components/ProgressViews.tsx`.
- In `apps/frontend/e2e/screens.e2e.mjs`, the default `EPIC` becomes 56 and the `progress` difference is recorded as
  signed off 2027-01-01.

## Verification

| Command                                                                                    | Result                                                   |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `npm run story:check` (lint, typecheck, changed tests)                                     | passed                                                   |
| `npm run test:full`, `npm test`                                                            | passed                                                   |
| `npm run format:check`, `lint`, `lint:css`, `npm run build`, `npm run check`               | passed (0 errors)                                        |
| `check:registry-stories`, `module-boundaries`, `page-inventory`, `design-audit:foundation` | passed                                                   |
| `npm run smoke`                                                                            | passed (cold and warm)                                   |
| `EPIC=56 npm run e2e:screens --workspace=@mandarin/frontend`                               | passed, all screens (`E2E_BASE_URL` on the running Vite) |

## Status

- Commits: one story commit
- Landed: the Progress summary card draws "Hear {n}" and "Say {n}" from `words.hear` and `words.say` in place of "Hear and
  Say not counted yet".
- Screen check: the default `EPIC` is 56, the `progress` line is recorded as signed off 2027-01-01, and its stub sends
  Hear 42 and Say 17 so the two rows are drawn with real numbers.
- Not done / limitations: the counts against the real app on the local database are checked at epic close (`npm run smoke`
  does not open Progress).
