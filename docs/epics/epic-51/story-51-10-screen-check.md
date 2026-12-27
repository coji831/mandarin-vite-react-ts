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

- [ ] `EPIC` is 51; the 26 ids are added with their addresses and states, signed in.
- [ ] `today-everyday` loses `rebuiltIn: 51` and runs signed in; the guest `/` entry stays covered until 52.
- [ ] Each screen is laid over the wireframe at 360px and every difference is in the README table.
- [ ] `npm run e2e:screens` passes on a server started for it.

### Screens

This story owns no new screen. It checks the 26 ids of 51-4 to 51-9 (the set in each story's "Screens" table) against
their frames, controls, states and value sources, and classes each difference in the epic README.

### Rules

- Wireframe screens are read from `docs/design/ui-redesign/wireframes.html`; each id is confirmed present once.
- `npm run check:system-map` is run; if it is red, the map is regenerated with `npm run generate:system-map`.

## Verification

| Command               | Result                         |
| --------------------- | ------------------------------ |
| `npm run e2e:screens` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: none.
