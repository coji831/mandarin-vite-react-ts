---
purpose: "Story 51-1: focus store (everyday or HSK)"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-1: Focus store

**Status:** planned

## Requirement

**As a** learner, **I want** my focus (everyday or HSK) remembered, **so that** Today shows the set I chose.

Verified: no focus field or store exists in `apps/frontend/src` or `apps/backend/src` today. The closest existing
fields are `track` (`fast_casual` | `standard_hsk`) and `goalObjective` on the learner model in
`apps/backend/prisma/schema.prisma`; this story does not reuse them (question 2 decided: a user column).

### Acceptance criteria

- [ ] A focus type `'everyday' | 'hsk'` is exported from the shared package and read by one hook.
- [ ] A signed-in learner's focus is stored per user in a user column (decided, question 2).
- [ ] A guest's focus is kept in local storage and falls back to `everyday` when unset; no crash.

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

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: store only; the toggle UI is 51-4.
