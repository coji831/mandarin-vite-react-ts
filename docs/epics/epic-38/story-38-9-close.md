---
purpose: "Story 38-9 — Close"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 38-9: Close

**Status:** planned

## Requirement

**As a** maintainer, **I want** the epic closed with its evidence, **so that** the next epics start from a recorded state.

Per `epic-close`.

### Acceptance criteria

- [ ] Verification artifact holds the suppression matrix and the band test result. _Verify: file exists, links resolve._
- [ ] Tier 1 and Tier 2 pass; surface table and truth-check recorded in the README; `epic-status: completed` set in the epic file. _Verify: `npm run epic:close`._

### Rules

- Do not reword an AC to pass; an undelivered AC stays unticked and the epic closes `completed-with-gaps`.

## Verification

| Command        | Result |
| -------------- | ------ |
| `npm run test` | —      |

## Status

- Commits: —
- Not done / limitations: —
