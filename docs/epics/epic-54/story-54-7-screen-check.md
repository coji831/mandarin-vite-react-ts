# Story 54-7: Screen check

**Status:** planned

## Requirement

**As the** owner, **I want** the 20 screens compared with their frames, **so that** drift is seen before the PR.

Extends `apps/frontend/e2e/screens.e2e.mjs`.

### Acceptance criteria

- [ ] `EPIC` is 54; every owned frame has an entry; `read` loses `rebuiltIn: 54` and the sentence-control exemption is removed.
- [ ] The page reachability test reaches `/read/typing` and `/read/:passageId` through buttons.
- [ ] A keyboard walk covers list → reader → word sheet → character sheet → back.

### Rules

- A difference is classed by the table in the roadmap; no exemption names epic 54.

## Verification

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
