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
`apps/backend/prisma/schema.prisma`; this story does not reuse them until open question 2 is answered.

### Acceptance criteria

- [ ] A focus type `'everyday' | 'hsk'` is exported from the shared package and read by one hook.
- [ ] A signed-in learner's focus is stored per user (open question 2: user column by default).
- [ ] A guest's focus is kept in local storage and falls back to `everyday` when unset; no crash.

### Rules

- No state inside a `components/` directory; the store lives in a store or hook module.
- Storage keys and column names are added to `.env.example` only if an env value is introduced (none planned).

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run test:frontend` | Pending: filled at story close       |

## Status

- Commits: —
- Not done / limitations: store only; the toggle UI is 51-4.
