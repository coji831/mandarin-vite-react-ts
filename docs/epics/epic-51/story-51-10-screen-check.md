---
purpose: "Story 51-10: raise the screen check to 51 and classify every wireframe difference"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-10: Screen check

**Status:** planned

## Requirement

**As a** reviewer, **I want** each epic 51 screen checked against the wireframe, **so that** every difference is named and classed.

Depends on 51-4 to 51-9. Carried from epic 50: raise `EPIC` in `apps/frontend/e2e/screens.e2e.mjs` (the constant is at
line 42, currently `50`; `today-everyday` carries `rebuiltIn: 51` at line 66).

### Acceptance criteria

- [ ] `EPIC` is 51; the 26 ids from the epic README are added with their addresses and states.
- [ ] Every wireframe difference is classed Must, Should, later epic or spine gap, per the epic README table.
- [ ] `npm run e2e:screens` passes on a server started for it.

### Rules

- Wireframe screens are read from `docs/design/ui-redesign/wireframes.html`; each id is confirmed present once.
- `npm run check:system-map` is run; if it is red, the map is regenerated with `npm run generate:system-map`.

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run e2e:screens` | Pending: filled at story close         |

## Status

- Commits: —
- Not done / limitations: none.
