---
purpose: "Story 44-01 — Per-user studied-row loader that feeds getStudiedSet, the Guardian whitelist"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 44-01: Studied-row loader

**Status:** planned

## Requirement

**As a** content Guardian, **I want** the learner's studied set read once per request, **so that** the vocab whitelist is the learner's own studied items and nothing else.

`getStudiedSet` is Epic 35's and is imported, never redeclared. `LearnerContextRepository.listStudyRows` (Epic 43-04) already reads the rows, so this story may reduce to exposing that read.

### Acceptance criteria

- [ ] A studied-set read returns `getStudiedSet(rows)` for the learner; verify with a unit test.
- [ ] A guest owner returns an empty set without a database read; verify with a unit test.
- [ ] No new SRS query is added outside the study module's reviewed read; verify by grep.

### Rules

- Import `getStudiedSet` from `@mandarin/shared-constants`; keys are `${itemType}:${itemId}`.
- Confirm the `itemType` vocabulary in this story. Decide the owner module here (default: reuse the assistant `LearnerContextRepository` read).

## Verification

| Command                                              | Result                                 |
| ---------------------------------------------------- | -------------------------------------- |
| `npm run test:full`                                  | planned; filled at build               |
| `npm run typecheck --workspace=@mandarin/backend`    | planned; filled at build               |

## Status

- Commits: none yet.
- Not done / limitations: all of it; planned.
