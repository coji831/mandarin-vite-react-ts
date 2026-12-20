---
purpose: "Story 43-10 — RAG-1/FV14 verification artifact: hit-rate and low-confidence/redirect trigger, fire-vs-hold recorded with date"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-10: RAG-1/FV14 verification artifact

**Status:** planned

## Requirement

**As a** product owner, **I want** the RAG-1 decision recorded from measured data, **so that** the embeddings build is either started or deliberately held.

The trigger is locked in `docs/planning/epics/epic-43.md` and FV14 (`feature-validation-2026.md:119,150`): golden-set top-1 hit-rate below 85 %, or 30 % or more of turns on the low-confidence or redirect path.

### Acceptance criteria

- [ ] Hit-rate is computed from the golden set; verify with the recorded command output in `logs/`.
- [ ] Low-confidence and redirect share is computed from Epic 34's outcome linkage and Epic 32's conversation capture; verify with the recorded query.
- [ ] Fire-vs-hold is recorded with its date in the close artifact; verify by reading it.

### Rules

- Depends on README open questions 2 and 3 (T20 store; outcome writes are best-effort).
- The embeddings build stays in the satellite; this story decides, it does not build.

## Verification

| Command                               | Result            |
| ------------------------------------- | ----------------- |
| `quality-gates` Tier 1 (rows 1-5, 21) | not run — planned |

## Status

- Commits: none yet.
- Not done / limitations: all. Depends on 43-06 and on the conversation outcome writes.
