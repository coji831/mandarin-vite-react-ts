---
purpose: "Story 34-9 — outcome linkage (recordOutcome), committed golden-set fixtures and RagMetricsService (RAG-1 hit-rate / redirect-share)"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-9: Outcome Linkage, Golden-Set Fixtures & RAG-1

**Status:** planned

## Requirement

**As a** backend engineer (operator and Epic 43's RAG-1 decision), **I want** an AI call's user
outcome attached to its log row and hit-rate/redirect-share computed, **so that** retrieval quality
is measurable when live rows arrive.

Built and tested on committed fixtures — live outcome producers are epics 42/43 (D11).

### Acceptance criteria

- [ ] `AICallLogWriter.recordOutcome(handle, patch)` updates `outcome`, `outcomeAt`, `retrievalHit`,
      `lowConfidence`, `redirect` by `(id, createdAt)` (partition-pruned); Zod-validated patch
      (`outcome` union `"accepted" | "rejected" | "low_confidence" | "redirect" | "abandoned"`,
      booleans optional); unknown callId → no-op + warn. _Verify: repository SQL-string tests
      (`createdAt` bounded), schema rejection tests, no-op test._
- [ ] `modules/ai/services/rag-metrics.service.ts` `RagMetricsService.compute(windowDays)` →
      `{ retrievalHitRate, redirectShare, sample, schemaValidRate }`: `retrievalHitRate = count(retrievalHit=true) / count(calls on retrieval surfaces with retrievalHit non-null)`;
      `redirectShare = count(redirect=true) / count(rows with outcome non-null)`; null when no sample.
      _Verify: unit tests on fixtures with exact numbers._
- [ ] Golden-set fixtures committed at
      `apps/backend/src/modules/ai/__tests__/fixtures/golden-set-outcomes.json` (rows tagged
      `goldenSetId`) and used to assert the computed numbers. _Verify: fixture-driven test._
- [ ] Edge cases: empty fixture → `null` rates + `sample: 0`; rows with no outcome excluded from the
      redirect-share denominator; `retrievalHit` on non-retrieval surfaces excluded from hit-rate;
      update on a scrubbed row still allowed. _Verify: unit tests._

### Rules

- Only the outcome columns update — no payload/token mutation on `recordOutcome`.
- No emitter of outcomes in 34; the golden-set fixtures are the test substrate.
- Aggregate queries are `createdAt`-bounded so partition pruning holds.

## Verification

| Command                                            | Result       |
| -------------------------------------------------- | ------------ |
| `cd apps/backend && npx vitest run src/modules/ai` | TBD at close |
| `npm run typecheck --workspace=@mandarin/backend`  | TBD at close |
| `npm test` (changed)                               | TBD at close |
| `npm run check:module-boundaries`                  | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: live outcome producers (42/43) and the RAG-1 decision (43) are out of 34;
  the cost snapshot exposes these numbers in 34-10.
