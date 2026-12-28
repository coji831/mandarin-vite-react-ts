---
purpose: "Story 51-1: focus store (everyday or HSK)"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-1: Focus store

**Status:** completed

## Requirement

**As a** learner, **I want** my focus (everyday or HSK) remembered, **so that** Today shows the set I chose.

Verified: no focus field or store exists in `apps/frontend/src` or `apps/backend/src` today. The closest existing
fields are `track` (`fast_casual` | `standard_hsk`) and `goalObjective` on the learner model in
`apps/backend/prisma/schema.prisma`; this story does not reuse them (question 2 decided: a user column).

### Acceptance criteria

- [x] A focus type `'everyday' | 'hsk'` is exported from the shared package and read by one hook.
- [x] A signed-in learner's focus is stored per user in a user column (decided, question 2).
- [x] A guest's focus is kept in local storage and falls back to `everyday` when unset; no crash.

### Screens

This story owns no screen. It records the focus control the Today screens use (`today-everyday`, `today-hsk`,
`today-offline`; `today-back` has no toggle).

| Screen                                         | Frame                                 | Controls (variant · text → target)                                                                    | States                                                                                 | Value sources                                                                                                     |
| ---------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `today-everyday`, `today-hsk`, `today-offline` | focus toggle row, under the title row | `Button` `control-active` "Everyday" (`aria-pressed`) → stays; `Button` `control` "HSK" → `today-hsk` | Button set: default, hover, focus, pressed, disabled, loading (owner confirms loading) | focus store: `'everyday' \| 'hsk'`, per user in a user column; guest value in local storage (decided, question 2) |

### Rules

- No state inside a `components/` directory; the store lives in a store or hook module.
- Storage keys and column names are added to `.env.example` only if an env value is introduced (none planned).

## Verification

| Command                                                                                         | Result                                                                                                            |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npx prisma validate` (apps/backend)                                                            | valid                                                                                                             |
| `npx prisma migrate diff --from-schema <HEAD schema> --to-schema prisma/schema.prisma --script` | `ALTER TABLE "User" ADD COLUMN "focusPreference" TEXT;`, additive and nullable; the migration file is this output |
| `npm run format:check`                                                                          | pass                                                                                                              |
| `npm run lint`                                                                                  | 0 errors; 33 warnings, none in touched files                                                                      |
| `npm run lint:css --workspace=@mandarin/frontend`                                               | 0 errors; 6 warnings, none in touched files                                                                       |
| `npm run build`                                                                                 | pass                                                                                                              |
| `npm run typecheck --workspace=@mandarin/backend`                                               | pass                                                                                                              |
| `npm run test:full` (run with `NODE_OPTIONS=--no-experimental-webstorage`, see Status)          | pass: 364 + 308 + 1 test files; 3711 + 2491 + 16 tests                                                            |

## Status

- Commits: recorded by `npm run epic:close`.
- Landed: the `focusPreference` user column (migration `20261227120000_add_user_focus_preference`); the `Focus` type in `packages/shared-types`; `GET` and `PUT /v1/preferences/focus` in the preferences module; the `useFocus` hook with a guest value in local storage; the route constant `preferencesFocus`; the OpenAPI path; unit tests. The route count in the OpenAPI header and in three route-count tests moved from 85 to 86.
- Not done / limitations: store only; the toggle UI is 51-4. The gates ran on Node 26.15.1, which exposes a global `localStorage` that breaks jsdom tests (AuthContext tests fail the same way); the run needs `NODE_OPTIONS=--no-experimental-webstorage`. This is not yet in `docs/guides/testing/known-failures.md`.
