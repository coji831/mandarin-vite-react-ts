---
purpose: "Story 42-8 — golden-set and outcome linkage tests, retrieval contract test, verification artifact"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 42-8: Golden-set tests and verification artifact

**Status:** completed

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

| Command                                                                                                                                                         | Result                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                               | exit 0                   |
| `npx vitest run src/modules/assistant src/prompts src/modules/ai src/modules/retrieval src/nest/__tests__/rate-limit-assistant-feedback.test.ts` (apps/backend) | 39 files, 348 tests pass |
| `npx eslint` on the touched test and modules (apps/backend)                                                                                                     | exit 0                   |
| `npm run format:check`                                                                                                                                          | exit 0                   |
| `npm run check:commit-message`                                                                                                                                  | exit 0                   |

## Status

- Commits: golden-set linkage test (4 tests, low-confidence 2/5 = 40%, retrieval-hit 4/6), retrieval conformance linked, and the verification artifact `verification-artifact-42-8.md` with the known gaps (top-1 not measurable, quota not refunded, outcome columns not written, lesson surface and passage subject).
- Gap fixes in the epic 42 fix commit: Explain writes the `retrievalHit`, `lowConfidence` and `redirect` outcome columns on its AICallLog row (artifact G4, outcome part closed). The grammar kind resolves through a grammar content source, so the grammar `db` step is reachable (artifact G6 closed). Quota is charged on success only (artifact G2 closed).
- Not done / limitations: top-1 accuracy is not measured (the Epic 34 fixture has no query or expected id), so the RAG-1 gate decision is left to the owner (artifact G1, still open). `goldenSetId` stays null on Explain rows (artifact G4, open): the fixture has no content id to map an explain request to a golden item. Full artifact: `docs/epics/epic-42/verification-artifact-42-8.md`.
