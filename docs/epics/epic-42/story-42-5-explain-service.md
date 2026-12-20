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
- [x] Generation calls `IAIQuota` before the vendor call and is recorded by the gateway's `AICallLog` write. Quota refusal throws the 429 quota error (see limitations for the usage-recording gap).
- [x] Guest requests use the same chain and the L5 demo quota; no Epic 42-local cap (AC5).

### Rules

- The Explain service consumes `Retriever` through its interface; it does not call `apiClient` and holds no state in a component.
- `IAIQuota` is imported as a contract, never redeclared; tests inject a fake.

## Verification

| Command                                                                                           | Result                                                  |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                 | pass, no errors                                         |
| `npx vitest run src/modules/assistant src/prompts src/modules/ai src/modules/retrieval` (backend) | pass, 269 of 269 across 30 files (17 new explain tests) |
| `npx eslint src/modules/assistant src/prompts` (backend)                                          | pass, 0 problems                                        |
| `npx prettier --check` on touched files                                                           | pass                                                    |
| `npm run build --workspace=@mandarin/backend`                                                     | pass                                                    |

## Status

- Commits: explain service with cache-first chain, `explain` prompt v1 (512 budget), `ExplainCacheStore` and `ExplainSubjectSource` seams, and the shared Explain DTOs in `packages/shared-types`.
- Not done / limitations:
  - The route, `ROUTE_PATTERNS` entry and Nest wiring are story 42-6's scope. The service is route-agnostic.
  - `IAIQuota` has no release or record method, so the quota is consumed before the vendor call and is not refunded on a gateway failure or empty body. Deferred to the architect; see the epic 42 README D8.
  - `AICallLog` rows come from the gateway write. The `retrievalHit`, `lowConfidence` and `redirect` outcome columns and `goldenSetId` are not set: the outcome patch needs an outcome value this story does not own, and `goldenSetId` has no writer path yet (story 42-8).
  - A quota refusal throws the 429 `HttpException` from `toQuotaHttpException`, as mnemonics does. It is not a `status` value, because `ExplainStatus` is `ok | candidates | empty`.
  - The retriever returns no hits for kind `grammar` in v1, so grammar items resolve to `empty` before the `db` step.
  - `db` explanations are not persisted and carry no `explainId`.
