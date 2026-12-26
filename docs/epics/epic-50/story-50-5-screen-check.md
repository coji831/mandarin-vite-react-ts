---
purpose: "Story 50-5: Screen check and review stops"
status: active
last-verified: 2026-12-26
type: story
---

# Story 50-5: Screen check and review stops

**Status:** planned

## Requirement

**As a** owner, **I want** the built app compared with the wireframe, and builds that stop for review, **so that** epics do not drift from the design.

The screens and the map of which epic owns them are in `docs/planning/epics-50-58.md`.

### Acceptance criteria

- [ ] `screens.e2e.mjs` takes a list of screen id, address and state, and checks tabs shown or hidden, tab order, the Menu entries, main button wording, no sideways scroll at 320 and 360 px, and 44 px targets.
- [ ] It writes a screenshot of each screen beside the wireframe screen for review.
- [ ] It fails when a listed screen id is not in `wireframes.html`.
- [ ] `epic-plan` stops for the owner's plan review and `epic-close` stops for the owner's audit before the PR merges, for epics 50 onward.

### Rules

- The wireframe is replaced whole, never edited by hand here.
- A check that cannot fail does not count.

## Verification

| Command | Result |
| ------- | ------ |
|         |        |

## Status

- Commits:
- Not done / limitations:
