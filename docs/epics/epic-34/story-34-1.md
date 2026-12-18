---
purpose: "Story 34-1 — IAIQuota contract, quota-exhausted error codes and the Epic 34 cost route key in the shared packages"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-1: Seam Contracts — `IAIQuota`, Error Codes & Cost Route Key

**Status:** planned

## Requirement

**As a** backend engineer, **I want** `IAIQuota`, the quota-exhausted error codes and 34's cost route
key to exist as shared contracts, **so that** consumers (42, 43, 44, 46) and every story of this epic
import one source of truth.

Contract-first: no backend code lands here; the values equal the epic's ratified quota table and the
OI-5 planning defaults (D8, D16).

### Acceptance criteria

- [ ] `packages/shared-types/src/index.ts` exports `AI_FEATURES` / `AIFeature`, `AI_QUOTA_DEFAULTS`,
      `QuotaDecisionReason`, `AIQuotaConsumeRequest`, `AIQuotaDecision`, `AIQuotaState`, `IAIQuota`
      with the shapes in the epic README's Seam contracts, `as const` constants, dependency-free.
      _Verify: shared-types typecheck + build._
- [ ] `packages/shared-constants/src/index.js` adds `ROUTE_PATTERNS.aiCost = "/v1/ai/cost"`;
      `index.d.ts` declares it. _Verify: shared-constants route test + typecheck._
- [ ] `ERROR_MESSAGES` gains `QUOTA_EXHAUSTED: "Daily AI quota reached"` and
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

| Command                        | Result       |
| ------------------------------ | ------------ |
| `npm run typecheck`            | TBD at close |
| `npm test` (changed)           | TBD at close |
| `npm run lint`                 | TBD at close |
| `npm run format:check:changed` | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: contracts only; the backend implementation lands in 34-2 … 34-11.
