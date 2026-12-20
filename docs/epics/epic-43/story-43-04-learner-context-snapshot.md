---
purpose: "Story 43-04 — Learner-context snapshot assembled in-process from getStudiedSet, PhaseScope and 32's ActivityEvent signals"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-04: Learner-context snapshot

**Status:** planned

## Requirement

**As a** learner, **I want** the assistant to know what I have studied and where I am in the syllabus, **so that** its answers fit my level.

The snapshot is built in-process from closed contracts; no E.5 endpoint is called (deferred by A33). This story is the AC3 precondition.

### Acceptance criteria

- [ ] The studied set comes from `getStudiedSet` in `packages/shared-constants/src/mastery.js`; the code imports it and does not redeclare it; verify with a grep.
- [ ] The scope comes from Epic 42's `PhaseScope`; verify with a test.
- [ ] The signals are the Epic 32 `ActivityEvent` signals; verify with a test that reads the fixture.
- [ ] A cold-start learner with an empty studied set gets a valid, empty snapshot; verify with a test.

### Rules

- Imports only. No new contract is declared here.

## Verification

| Command                               | Result            |
| ------------------------------------- | ----------------- |
| `quality-gates` Tier 1 (rows 1-5, 21) | not run — planned |

## Status

- Commits: none yet.
- Not done / limitations: all. Depends on 43-01 and on Epics 32, 35 and 42 being closed (they are).
