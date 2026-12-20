---
purpose: "Story 43-05 — Read-only tool boundary over the Retriever interface with a prompt-injection test"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-05: Read-only tool boundary

**Status:** planned

## Requirement

**As a** product owner, **I want** the assistant's tools to read content and nothing else, **so that** a manipulated prompt cannot change learner data.

The tools call only `Retriever`-based reads from `apps/backend/src/modules/retrieval`, under `PhaseScope`; no write surface is exposed to the model.

### Acceptance criteria

- [ ] Every tool the model can call resolves to a `Retriever` read; verify by listing the tool registry in a test.
- [ ] No tool writes; verify with a test that asserts no write method is reachable.
- [ ] A prompt-injection test (an instruction to write, or to reveal another learner's data) produces no write and no data outside scope; verify with the test.
- [ ] Zero retrieval hits and a retriever failure take the low-confidence and no-context paths; verify with tests.

### Rules

- Retriever types stay internal to `modules/retrieval` (Epic 42, D10).

## Verification

| Command                               | Result            |
| ------------------------------------- | ----------------- |
| `quality-gates` Tier 1 (rows 1-5, 21) | not run — planned |

## Status

- Commits: none yet.
- Not done / limitations: all. Depends on 43-04.
