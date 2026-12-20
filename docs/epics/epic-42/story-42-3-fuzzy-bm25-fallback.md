---
purpose: "Story 42-3 — fuzzy and BM25 retrieval tiers plus low-confidence candidate fallback"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-3: Fuzzy and BM25 tiers and candidate fallback

**Status:** planned

## Requirement

**As a** learner whose query is misspelled or loosely worded, **I want** close matches and candidate cards instead of nothing, **so that** I can pick the intended item.

Candidate cards cover fuzzy-retrieval misses. Decline-and-redirect is not used (AC2).

### Acceptance criteria

- [ ] Fuzzy (NFKC-normalised edit distance) and BM25 tiers run after the exact tiers of 42-2 and tag hits `fuzzy_nfkc` or `bm25` (AC1).
- [ ] When the best score is below the confidence threshold, `confidence` is `low` and `candidates` is populated; no decline result is returned (AC2).
- [ ] A test covers a misspelled query that returns candidates and a no-match query that returns `confidence: "none"` with an empty candidate list.

### Rules

- Retrieval stays deterministic: no embeddings (RAG gate not reached).
- Threshold values are constants in `modules/retrieval`, not in the UI.

## Verification

| Command        | Result                                 |
| -------------- | -------------------------------------- |
| `npm run test` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
