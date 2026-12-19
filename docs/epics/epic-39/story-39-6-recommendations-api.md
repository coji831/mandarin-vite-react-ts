---
purpose: "Story 39-6 — Recommendations endpoint"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 39-6: Recommendations endpoint

**As a** learner, **I want** up to three passages suggested from words I have studied, **so that** my next reading is one I can already read.

The rule is a share-of-tokens score over the studied set; no LLM and no vector search.

## Acceptance criteria

- [ ] `GET /v1/readers/recommendations` returns at most three `{ passageId, reason }`, ranked by the share of a passage's tokens in `getStudiedSet`. Verify: endpoint test.
- [ ] Passages with zero overlap are excluded. Verify: test.
- [ ] `reason` reads "Uses N words you have studied". Verify: test.
- [ ] A guest receives an empty array. Verify: test.

## Rules

- Studied set comes from the shared `getStudiedSet` (Epic 35); no local studied rule.
- Rule and score only. No LLM ranking, no embedding.
- Independent of 39-2 to 39-5; may run after 39-1.
- Route constant added to `ROUTE_PATTERNS` (readers block) in the same commit.

## Verification

| Command                                                   | Result                       |
| --------------------------------------------------------- | ---------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)                     | pending (story not started)  |

## Status

- Commits: none yet.
- Not done / limitations: all acceptance criteria pending. The identity gap in `findPassages` is recorded in the README Known gaps.
