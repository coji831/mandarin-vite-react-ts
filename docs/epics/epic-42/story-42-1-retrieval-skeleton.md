---
purpose: "Story 42-1 — modules/retrieval skeleton: Retriever interface, PhaseScope, DeterministicRetriever stub, conformance test"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 42-1: Retrieval module skeleton

**Status:** completed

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

| Command                                               | Result                                                   |
| ----------------------------------------------------- | -------------------------------------------------------- |
| `npx vitest run src/modules/retrieval` (apps/backend) | pass: 1 file, 3 tests (conformance)                      |
| `npm run typecheck --workspace=@mandarin/backend`     | pass: `tsc --noEmit` clean                               |
| `npx eslint src/modules/retrieval` (apps/backend)     | pass: no findings in the new module                      |
| `npm run format:check`                                | pass: all matched files use Prettier code style          |
| `npm run lint`                                        | pass: 0 errors; 30 warnings, none in `modules/retrieval` |
| `npm run build`                                       | pass: frontend and backend workspaces build              |
| `npm test`                                            | pass: 3 files, 82 tests (changed scope)                  |
| `npm run check:commit-message`                        | pass: 1 checked, 0 findings                              |

## Status

- Commits: `modules/retrieval` skeleton landed: `Retriever`, `PhaseScope`, `RetrievalQuery`, `RetrievalHit`, `RetrievalResult` types (internal, exported through the module barrel only); `DeterministicRetriever` stub returning `confidence: "none"` with empty hits; conformance test.
- Not done / limitations: match tiers (content_id, glyph, pinyin, NFKC fuzzy, BM25) and PhaseScope ranking are stories 42-2 and 42-3. Types follow the story objective: `grammarPhase` is a number (matches the `Int` `GrammarPattern.phase`), `kind` is the `"word" | "grammar" | "any"` union. The epic README seam lists `kind` and `grammarPhase` as strings and `matchedBy` as `fuzzy_nfkc`, which the code follows for `matchedBy` only.
