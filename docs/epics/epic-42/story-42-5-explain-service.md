---
purpose: "Story 42-5 — Explain service: curated, cache, db, generate via IAIGateway task explain, 512 budget, IAIQuota on generation, AICallLog write, guest path"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 42-5: Explain service

**Status:** completed

## Requirement

**As a** learner reading a lesson or reading, **I want** a short explanation that is served from stored content first, **so that** known items cost nothing and generation runs only on a miss.

The chain is curated, then `ExplainCache`, then shared database rows, then generation through `IAIGateway` task `explain` (`apps/backend/src/modules/ai/types/ai-tasks.ts`).

### Acceptance criteria

- [ ] `POST /v1/assistant/explain` is added to `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (D3). Not met here: the route is story 42-6's scope; this story exposes the route-agnostic service only.
- [x] Curated, cache and DB hits return without any gateway or vendor call (AC2).
- [x] Generation caps output at 512 tokens via `maxOutputTokens`, truncates at a sentence boundary and sets `truncated` (AC3, D7).
- [x] Quota follows D8 (success only). `IAIQuota.state` checks headroom before the vendor call; `IAIQuota.consume` runs only after a usable body. A refusal at either point answers `status: "quota_exhausted"` with HTTP 200 and writes no row. A failed generation, empty body or gateway error consumes nothing. The gateway's `AICallLog` row records the call, and the explain outcome (`accepted`, `retrievalHit` true, `lowConfidence` false, `redirect` false) is written onto it.
- [x] Guest requests use the same chain and the L5 demo quota; no Epic 42-local cap (AC5).

### Rules

- The Explain service consumes `Retriever` through its interface; it does not call `apiClient` and holds no state in a component.
- `IAIQuota` is imported as a contract, never redeclared; tests inject a fake.

## Verification

| Command                                                                                                                                                    | Result                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                          | pass, no errors                                  |
| `npx vitest run src/modules/assistant src/prompts src/modules/ai src/modules/retrieval src/nest/__tests__/rate-limit-assistant-feedback.test.ts` (backend) | pass, 348 of 348 across 39 files                 |
| `npx eslint` on the assistant, retrieval, ai barrel, prompts barrel and rate-limit paths (backend)                                                         | pass, 0 problems                                 |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                          | pass, no errors                                  |
| `npm run format:check`                                                                                                                                     | pass                                             |
| `npm run test:full`                                                                                                                                        | non-frontend suites pass (250 files, 2595 tests) |
| `npx vitest run src/prompts src/modules/assistant` (backend, 2026-12-20, L2-only fix)                                                                      | pass, 91 of 91 across 7 files                    |
| `npx vitest run src/prompts src/modules/assistant` (backend, 2026-12-20, level-scaled fix)                                                                 | pass, 93 of 93 across 7 files                    |
| `POST http://localhost:3001/api/v1/assistant/explain` `{"contentId":"w_00002","kind":"word","level":1}` (2026-12-20, live)                                 | `status` ok, `source` generated, Chinese body    |

## Status

- Commits: explain service with cache-first chain, `explain` prompt v1 (512 budget), `ExplainCacheStore` and `ExplainSubjectSource` seams, and the shared Explain DTOs in `packages/shared-types`.
- Not done / limitations:
  - The route, `ROUTE_PATTERNS` entry and Nest wiring are story 42-6's scope. The service is route-agnostic.
  - Quota is charged on success only (D8). A failed generation consumes nothing, because consume runs after the body is validated.
  - `ExplainService` writes the `AICallLog` outcome columns through `AICallLogWriter.recordOutcome`: `retrievalHit` true, `lowConfidence` false, `redirect` false, on a written explain. `goldenSetId` stays null: the Epic 34 fixture rows carry `goldenSetId` but no content id or query text, so an explain request has no mapping to a golden item.
  - A quota refusal is the structured `quota_exhausted` status with HTTP 200, not a 429. `ExplainResponse.quota` was removed as unused.
  - The retriever resolves kind `grammar` through `GrammarContentRepository` (content_id, then fuzzy and BM25 over name and structure), so grammar items can reach the `db` step.
  - `db` explanations are not persisted and carry no `explainId`.
  - CLOSED (2026-12-20): the explain body was generated in English, but the epic requires L2-only (target-language) definitions (the L2-only rule in `docs/planning/epics/epic-42.md`). The `explain` prompt v1 now asks for Simplified Chinese only and forbids a first-language translation or English gloss; the JSON `{ body }` envelope is unchanged. Live check: `w_00002` (generated) returned a Chinese body. `w_00001` returned a cached English row written before the fix, so it does not exercise the prompt; it is not regenerated.
  - CLOSED (2026-12-20): the explain prompt did not receive the item's HSK level, so the body was not level-scaled (AC4). `ExplainPromptInput` now has `level`; `ExplainService` passes `request.level` into the prompt; prompt v1 states `HSK level: N`, asks for the body at that level, and keeps vocabulary inside HSK 1-2. Cache-key behaviour is unchanged (the level was already in the key). Unit tests cover the level in the prompt and the service call. Live level-1 and level-2 check: not run in this change.
  - Live verification that passed (2026-12-20, after the migration in story 42-4 was applied): explain returns `status` `ok` with `source` `generated`; a repeat call returns `source` `cache`.
