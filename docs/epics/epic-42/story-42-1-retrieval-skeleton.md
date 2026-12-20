---
purpose: "Story 42-1 — modules/retrieval skeleton: Retriever interface, PhaseScope, DeterministicRetriever stub, conformance test"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-1: Retrieval module skeleton

**Status:** planned

## Requirement

**As a** backend engineer, **I want** a first-class `modules/retrieval` with the `Retriever` interface, `PhaseScope` and a `DeterministicRetriever` stub, **so that** Explain and later epics 43 and 44 consume one contract.

The interface is the seam; consumers inject in-memory fakes and redeclare nothing. This story is first in the epic.

### Acceptance criteria

- [ ] `apps/backend/src/modules/retrieval` exists and exports `Retriever`, `PhaseScope`, `RetrievalQuery`, `RetrievalHit`, `RetrievalResult` (types internal to the module, D10).
- [ ] `DeterministicRetriever` implements `Retriever` and returns an empty `RetrievalResult` with `confidence: "none"` for every query (stub).
- [ ] A conformance test asserts that `DeterministicRetriever` satisfies `Retriever` (AC1).

### Rules

- Retriever types stay inside `modules/retrieval`; Explain DTOs go to `packages/shared-types` (D10).
- No embeddings, no Redis, no pgvector writes in this story.

## Verification

| Command        | Result                                 |
| -------------- | -------------------------------------- |
| `npm run test` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
