---
purpose: "Story 42-3 — fuzzy and BM25 retrieval tiers plus low-confidence candidate fallback"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 42-3: Fuzzy and BM25 tiers and candidate fallback

**Status:** completed

## Requirement

**As a** learner whose query is misspelled or loosely worded, **I want** close matches and candidate cards instead of nothing, **so that** I can pick the intended item.

Candidate cards cover fuzzy-retrieval misses. Decline-and-redirect is not used (AC2).

### Acceptance criteria

- [x] Fuzzy (NFKC-normalised edit distance) and BM25 tiers run after the exact tiers of 42-2 and tag hits `fuzzy_nfkc` or `bm25` (AC1).
- [x] When the best score is below the confidence threshold, `confidence` is `low` and `candidates` is populated; no decline result is returned (AC2).
- [x] A test covers a misspelled query that returns candidates and a no-match query that returns `confidence: "none"` with an empty candidate list.

### Rules

- Retrieval stays deterministic: no embeddings (RAG gate not reached).
- Threshold values are constants in `modules/retrieval`, not in the UI.

## Verification

| Command                                               | Result                                                                                    |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`     | pass, no errors                                                                           |
| `npx vitest run src/modules/retrieval` (apps/backend) | pass, 4 files, 31 tests                                                                   |
| `npx eslint src/modules/retrieval` (apps/backend)     | pass, 0 problems                                                                          |
| `npm run format:check`                                | pass, all matched files use Prettier code style                                           |
| `npm run build`                                       | pass                                                                                      |
| `npm test`                                            | pass, 3 projects, 100 + 82 + 31 tests                                                     |
| `npm run check:commit-message`                        | pass over the pre-commit range; the new commit is checked by the same gate after it lands |

## Status

- Commits: fuzzy (NFKC edit-distance) and BM25 tiers after the exact tiers; `findAllWords` added to the `RetrievalContentSource` seam (Prisma and in-memory fake); confidence from best match quality with a `low` candidate fallback and no decline; `none` only with no matches.
- Not done / limitations:
  - `grammarPhase` stays `number` (matches the schema `Int` and `GrammarPattern.phase`). The README seam lists `string`; this is the open item from story 42-1. The README seam text is not edited here; reconcile it at epic close.
  - The fuzzy and BM25 tiers load the whole word corpus per fallback query (`findAllWords`). Acceptable for v1; an index or a bounded candidate query is a follow-up if the word table grows.
  - BM25 tokens are Han characters and pinyin syllables (no word segmentation). BM25 quality is below the confidence threshold by design, so BM25 hits always return as `low` candidates.
  - Grammar kind still returns `none` (no grammar source yet).
