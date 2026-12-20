---
purpose: "Story 43-10 — RAG-1/FV14 verification artifact: hit-rate and low-confidence/redirect trigger, fire-vs-hold recorded with date"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-10: RAG-1/FV14 verification artifact

**Status:** completed

## Requirement

**As a** product owner, **I want** the RAG-1 decision recorded from measured data, **so that** the embeddings build is either started or deliberately held.

The trigger is locked in `docs/planning/epics/epic-43.md` and FV14 (`feature-validation-2026.md:119,150`): golden-set top-1 hit-rate below 85 %, or 30 % or more of turns on the low-confidence or redirect path.

### Acceptance criteria

- [x] Hit-rate is computed from the golden set; verify with the recorded command output in `logs/`.
- [ ] Low-confidence and redirect share is computed from Epic 34's outcome linkage and Epic 32's conversation capture; verify with the recorded query. Not delivered: no production outcome rows exist, and conversation turns write no `AICallLog` outcome columns. The golden-set share (42.5 %) is recorded in its place; the production share stays open.
- [x] Fire-vs-hold is recorded with its date in the close artifact; verify by reading it.

### Rules

- Depends on README open questions 2 and 3 (T20 store; outcome writes are best-effort).
- The embeddings build stays in the satellite; this story decides, it does not build.

## Verification

| Command                                                                                       | Result                                                                    |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run format:check`                                                                        | exit 0                                                                    |
| `npm run lint`                                                                                | exit 0                                                                    |
| `npm run typecheck --workspace=@mandarin/backend`                                             | exit 0                                                                    |
| `npm run build`                                                                               | exit 0                                                                    |
| `npx vitest run src/modules/retrieval/__tests__/seed-golden-queries.test.ts` (`apps/backend`) | 3 of 3 pass; seed top-1 floor 30/36 and low-confidence ceiling 17/40 hold |
| Prettier on `story-43-04-learner-context-snapshot.md` (folded into the 43-04 commit)          | `prettier --check` exit 0                                                 |

Tier 1 row 5 (`npm test`): exit 0, 3 files and 82 tests pass. Tier 1 row 21 (`npm run check:commit-message`) reads git history, so it runs after this commit lands. The artifact is `docs/epics/epic-43/verification-artifact-43-10.md`.

## Status

- Commits: one commit for this story (`docs(epic-43): rag-1 fv14 verification artifact (43-10)`); the 43-04 format fix is folded into the 43-04 commit.
- FV14 call: **fire**, recorded 2026-12-21 in the verification artifact, on the seed golden-set figures (top-1 83.3 %, low-confidence 42.5 %). Recommendation taken; owner may override.
- Not done / limitations: AC2 (production low-confidence and redirect share). No production outcome rows exist, and conversation turns write no `AICallLog` outcome columns (epic-43 open question 3). Top-1 live re-measure remains pending (42-8 G1).
