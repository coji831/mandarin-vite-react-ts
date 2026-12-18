---
purpose: "Story 36-5 — writing-subset copy (UI-FIX-02) and reachable-set check"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 36-5: Writing-Subset Copy and Reachable Set

**Status:** completed

## Requirement

**As a** learner, **I want** to know the subset I am practising, **so that** the 100 characters match what the canvas reaches.

### Acceptance criteria

- [x] Canvas renders "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)" verbatim (story assertion).
- [x] The reachable set in the canvas equals the 100 `isHskHandwritingSubset` characters (test).

### Rules

- The count is measured from the seed, not carried forward.

## Verification

| Command                                                                                                                              | Result         |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| `npm run typecheck`                                                                                                                  | pass           |
| `npx vitest run src/features/writing-practice` (SubsetReachable: copy verbatim; reachable set == seed `isHskHandwritingSubset`, 100) | pass, 14 tests |
| `npx eslint` on touched files                                                                                                        | clean          |

## Status

- Commits: feat(epic-36): writing subset copy and reachable set
- Not done / limitations: none. Measured subset count: 100 (seed `character-tags.json`). `?char=` outside the subset now shows the empty state; the e2e URL moved from 我 (not in the subset) to 不.
