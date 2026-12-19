---
purpose: "Story 39-6 — Recommendations endpoint"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 39-6: Recommendations endpoint

**As a** learner, **I want** up to three passages suggested from words I have studied, **so that** my next reading is one I can already read.

The rule is a share-of-tokens score over the studied set; no LLM and no vector search.

## Acceptance criteria

- [x] `GET /v1/readers/recommendations` returns at most three `{ passageId, reason }`, ranked by the share of a passage's tokens in `getStudiedSet`. Verify: endpoint test.
- [x] Passages with zero overlap are excluded. Verify: test.
- [x] `reason` reads "Uses N words you have studied". Verify: test.
- [x] A guest receives an empty array. Verify: test.

## Rules

- Studied set comes from the shared `getStudiedSet` (Epic 35); no local studied rule.
- Rule and score only. No LLM ranking, no embedding.
- Independent of 39-2 to 39-5; may run after 39-1.
- Route constant added to `ROUTE_PATTERNS` (readers block) in the same commit.

## Verification

| Command                                                                | Result                                                                                                                                                     |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check`                                                 | pass                                                                                                                                                       |
| `npm run lint`                                                         | 0 errors; warnings only in files this story does not touch                                                                                                 |
| `npm run lint:css --workspace=@mandarin/frontend`                      | 0 errors; warnings only in files this story does not touch                                                                                                 |
| `npm run build`                                                        | exit 0                                                                                                                                                     |
| `npm run typecheck --workspace=@mandarin/backend`                      | exit 0                                                                                                                                                     |
| `npm test`                                                             | exit 0; all changed-scope files pass                                                                                                                       |
| `npm run test:full` (route change)                                     | exit 0; no failures                                                                                                                                        |
| `npx vitest run` on readers, optional-auth guard, openapi count suites | 18 files, 225 tests pass (ranking, zero overlap, cap 3, reason, guest empty, empty studied set, per-user isolation, no ruby/rt, route in `ROUTE_PATTERNS`) |
| `quality-gates` row 21 (`check:commit-message`)                        | pass for the subject `feat(epic-39): add rule-based reading recommendations endpoint`                                                                      |

### Fix pass verification

| Command                                                                        | Result                                                                                                                                                                        |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run` (readers, review, nest guards, goal-router and study openapi) | 54 files, 593 tests pass; covers own-passage exclusion, narrowing (no segmentation for non-candidates), bounded concurrency (in-flight <= 4), tie order, `mapWithConcurrency` |
| `npm run format:check`                                                         | pass                                                                                                                                                                          |
| `npm run lint`                                                                 | 0 errors; warnings only in untouched files                                                                                                                                    |
| `npm run lint:css --workspace=@mandarin/frontend`                              | 0 errors; warnings only in untouched stylesheets                                                                                                                              |
| `npm run build`                                                                | exit 0                                                                                                                                                                        |
| `npm run typecheck --workspace=@mandarin/backend`                              | pass                                                                                                                                                                          |
| `npm run test:full`                                                            | backend 213 files / 2244 tests pass; frontend 235 files / 1832 tests pass                                                                                                     |

## Status

- Commits: one (this story's commit; the SHA is derived by `npm run epic:close`).
- Landed: `GET /v1/readers/recommendations` (optional auth). Up to three `{ passageId, reason }` ranked by the share of a passage's Hanzi tokens in the shared `getStudiedSet` over the caller's word SRS rows; zero-overlap passages excluded; guest or empty studied set returns an empty list without a passage read. Route constant in `ROUTE_PATTERNS`, openapi path, optional-auth inventory row, path-count assertions 70 to 71.
- Fix pass (review REJECTED, F-S4 and N-B1/N-B3/N-B4): the caller's own generated passages are excluded, as `listPassages` does. Candidate narrowing: a passage is segmented only when its text contains a studied word's glyph (`ReadersRepository.findWordGlyphs`; a token can carry a studied wordId only when its glyph appears in the text), so the cold-cache work drops to the candidates. Cold-cache segmentation runs with bounded concurrency (`RECOMMENDATION_SEGMENT_CONCURRENCY`, `mapWithConcurrency`), keeping candidate order, so the ranking and its tie-break are unchanged. `RECOMMENDATION_LIMIT` keeps one backend source (`recommendations.ts`); the frontend constant carries a tie-back comment. The optional-auth inventory keys its signature rows by method name, not line.
- Not done / limitations: the candidate read still loads passages through `findPassages`, so the identity gap is inherited (README Known gaps, `readers-nest.controller.ts` `listPassages`); a passage generated by another user can be recommended. The narrowing cuts segmentation work, not the row load. No recommendation cache. Dismissal is client-side (39-7).
