---
purpose: "Story 34-1 — IAIQuota contract, quota-exhausted error codes and the Epic 34 cost route key in the shared packages"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-1: Seam Contracts — `IAIQuota`, Error Codes & Cost Route Key

**Status:** completed

## Requirement

**As a** backend engineer, **I want** `IAIQuota`, the quota-exhausted error codes and 34's cost route
key to exist as shared contracts, **so that** consumers (42, 43, 44, 46) and every story of this epic
import one source of truth.

Contract-first: no backend code lands here; the values equal the epic's ratified quota table and the
OI-5 planning defaults (D8, D16).

### Acceptance criteria

- [x] `packages/shared-types/src/index.ts` exports `AI_FEATURES` / `AIFeature`, `AI_QUOTA_DEFAULTS`,
      `QuotaDecisionReason`, `AIQuotaConsumeRequest`, `AIQuotaDecision`, `AIQuotaState`, `IAIQuota`
      with the shapes in the epic README's Seam contracts, `as const` constants, dependency-free.
      _Verify: shared-types typecheck + build._
- [x] `packages/shared-constants/src/index.js` adds `ROUTE_PATTERNS.aiCost = "/v1/ai/cost"`;
      `index.d.ts` declares it. _Verify: shared-constants route test + typecheck._
- [x] `ERROR_MESSAGES` gains `QUOTA_EXHAUSTED: "Daily AI quota reached"` and
      `AI_CACHE_ONLY: "Guest AI generation is paused for today"`; `index.d.ts` declares both.
      _Verify: shared-constants error-constant test (keys, exact values, `index.d.ts` parity)._

### Rules

- `packages/shared-types` stays dependency-free — no `zod` import (its Zod schemas live in the
  backend).
- Values equal the epic quota table and the OI-5 planning defaults; no ASR guest row (`asr` is an
  `AIFeature` log surface only — Epic 31 owns `toneGateAttemptBudget`).
- Error keys are added beside the existing keys without reordering them; the `AI_FEATURES` list is
  closed (no duplicates).
- No backend code, no route handler, no consumer wiring in this story.

## Verification

| Command                                                                    | Result                                                                                                                         |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm run typecheck`                                                        | Pass — backend + shared-utils `tsc --noEmit`, 0 errors; `npx tsc -p packages/shared-types/tsconfig.json --noEmit` 0 errors     |
| `npm test` (changed)                                                       | Pass — backend 32 files / 415 tests, frontend 150 files / 1085 tests, shared-constants 7 files / 47 tests, shared-utils 3 / 82 |
| `npm run lint`                                                             | Pass — 0 errors (30 pre-existing frontend warnings)                                                                            |
| `npm run format:check:changed`                                             | Pass — 4 changed files, every changed file formatted                                                                           |
| `cd packages/shared-constants && npx vitest run --config vitest.config.ts` | Pass — 7 files / 47 tests                                                                                                      |

## Status

- Commits: `IAIQuota` contract (`AI_FEATURES`, `AI_QUOTA_DEFAULTS`, decision/state types) in
  `packages/shared-types`; `ROUTE_PATTERNS.aiCost` + `ERROR_MESSAGES.QUOTA_EXHAUSTED` /
  `AI_CACHE_ONLY` in `packages/shared-constants` (runtime + `index.d.ts`); shared-constants contract
  test.
- Not done / limitations: contracts only; the backend implementation lands in 34-2 … 34-11.
