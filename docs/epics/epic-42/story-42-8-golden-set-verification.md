---
purpose: "Story 42-8 — golden-set and outcome linkage tests, retrieval contract test, verification artifact"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-8: Golden-set tests and verification artifact

**Status:** planned

## Requirement

**As the epic owner, I want** the golden set and the retrieval contract proven by tests and recorded in a verification artifact, **so that** the close can cite evidence rather than memory.

Golden-set authoring rides Epic 34's M2; this story links outcomes to it.

### Acceptance criteria

- [ ] Golden-set tests run retrieval over the Epic 34 golden set and record top-1 accuracy and low-confidence rate (AC1, AC3).
- [ ] The retrieval contract test (`DeterministicRetriever` satisfies `Retriever`) is linked from the artifact (AC1).
- [ ] A verification artifact `docs/epics/epic-42/verification-artifact-42-8.md` records the commands and results.

### Rules

- The artifact is a record, not a plan; measured numbers only.
- Numbers feed the RAG-1 gate decision (top-1 below 85% or at least 30% low-confidence turns).

## Verification

| Command        | Result                                 |
| -------------- | -------------------------------------- |
| `npm run test` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
