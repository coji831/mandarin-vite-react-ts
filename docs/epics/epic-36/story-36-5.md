---
purpose: "Story 36-5 — writing-subset copy (UI-FIX-02) and reachable-set check"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 36-5: Writing-Subset Copy and Reachable Set

**Status:** planned

## Requirement

**As a** learner, **I want** to know the subset I am practising, **so that** the 100 characters match what the canvas reaches.

### Acceptance criteria

- [ ] Canvas renders "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)" verbatim (story assertion).
- [ ] The reachable set in the canvas equals the 100 `isHskHandwritingSubset` characters (test).

### Rules

- The count is measured from the seed, not carried forward.

## Verification

| Command               | Result  |
| --------------------- | ------- |
| `npm run test:frontend` | pending |

## Status

- Commits: pending
- Not done / limitations: none
