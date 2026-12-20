---
purpose: "Story 42-5 — Explain service: curated, cache, db, generate via IAIGateway task explain, 512 budget, IAIQuota on generation, AICallLog write, guest path"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-5: Explain service

**Status:** planned

## Requirement

**As a** learner reading a lesson or reading, **I want** a short explanation that is served from stored content first, **so that** known items cost nothing and generation runs only on a miss.

The chain is curated, then `ExplainCache`, then shared database rows, then generation through `IAIGateway` task `explain` (`apps/backend/src/modules/ai/types/ai-tasks.ts`).

### Acceptance criteria

- [ ] `POST /v1/assistant/explain` is added to `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` in this story (D3).
- [ ] Curated, cache and DB hits return without any gateway or vendor call (AC2).
- [ ] Generation caps output at 512 tokens via `maxOutputTokens`, truncates at a sentence boundary and sets `truncated` (AC3, D7).
- [ ] Generation calls `IAIQuota` before the vendor call, writes `AICallLog`, and records usage only on success; a quota refusal returns the quota-exhausted status (AC3, D8).
- [ ] Guest requests use the same chain and the L5 demo quota; no Epic 42-local cap (AC5).

### Rules

- The Explain service consumes `Retriever` through its interface; it does not call `apiClient` and holds no state in a component.
- `IAIQuota` is imported as a contract, never redeclared; tests inject a fake.

## Verification

| Command        | Result                                 |
| -------------- | -------------------------------------- |
| `npm run test` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
