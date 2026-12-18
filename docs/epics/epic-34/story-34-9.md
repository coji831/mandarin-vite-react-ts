---
purpose: "Story 34-9 — outcome linkage (recordOutcome), committed golden-set fixtures and RagMetricsService (RAG-1 hit-rate / redirect-share)"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-9: Outcome Linkage, Golden-Set Fixtures & RAG-1

**Status:** completed

## Requirement

**As a** backend engineer (operator and Epic 43's RAG-1 decision), **I want** an AI call's user
outcome attached to its log row and hit-rate/redirect-share computed, **so that** retrieval quality
is measurable when live rows arrive.

Built and tested on committed fixtures — live outcome producers are epics 42/43 (D11).

### Acceptance criteria

- [x] `AICallLogWriter.recordOutcome(handle, patch)` updates `outcome`, `outcomeAt`, `retrievalHit`,
      `lowConfidence`, `redirect` by `(id, createdAt)` (partition-pruned); Zod-validated patch
      (`outcome` union `"accepted" | "rejected" | "low_confidence" | "redirect" | "abandoned"`,
      booleans optional); unknown callId → no-op + warn. _Verify: repository SQL-string tests
      (`createdAt` bounded), schema rejection tests, no-op test._
- [x] `modules/ai/services/rag-metrics.service.ts` `RagMetricsService.compute(windowDays)` →
      `{ retrievalHitRate, redirectShare, sample, schemaValidRate }`: `retrievalHitRate = count(retrievalHit=true) / count(calls on retrieval surfaces with retrievalHit non-null)`;
      `redirectShare = count(redirect=true) / count(rows with outcome non-null)`; null when no sample.
      _Verify: unit tests on fixtures with exact numbers._
- [x] Golden-set fixtures committed at
      `apps/backend/src/modules/ai/__tests__/fixtures/golden-set-outcomes.json` (rows tagged
      `goldenSetId`) and used to assert the computed numbers. _Verify: fixture-driven test._
- [x] Edge cases: empty fixture → `null` rates + `sample: 0`; rows with no outcome excluded from the
      redirect-share denominator; `retrievalHit` on non-retrieval surfaces excluded from hit-rate;
      update on a scrubbed row still allowed. _Verify: unit tests._

### Rules

- Only the outcome columns update — no payload/token mutation on `recordOutcome`.
- No emitter of outcomes in 34; the golden-set fixtures are the test substrate.
- Aggregate queries are `createdAt`-bounded so partition pruning holds.

## Verification

| Command                                            | Result                                                                                             |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/ai` | Pass — 18 files / 161 tests (incl. `ai-outcome-writer.test.ts` 6, `rag-metrics.service.test.ts` 8) |
| `npm run test:full --workspace=@mandarin/backend`  | Pass — 156 files / 1620 tests                                                                      |
| `npm run typecheck --workspace=@mandarin/backend`  | Pass — 0 errors                                                                                    |
| `npm run check:module-boundaries`                  | Pass — 0 violations, naming guard clean                                                            |
| `npm run lint`                                     | Pass — 0 errors (30 pre-existing frontend warnings)                                                |
| `npm run build`                                    | Pass — all workspaces built                                                                        |
| `npm run format:check:changed`                     | Pass — 11 changed files checked, all formatted                                                     |

## Status

- Commits: `AI_OUTCOMES` union + `AIOutcomePatch` + `AICallLogOutcomeAggregate` types; strict
  `ai-outcome-patch.schema.ts`; `AICallLogRepository.updateOutcome` (parameterized `UPDATE` touching
  only outcome columns, `WHERE "id" = $N AND "createdAt" = $M`, no `payloadScrubbed` predicate so
  scrubbed rows stay updatable) and `aggregateOutcomes` (`createdAt`-bounded `COUNT(*) FILTER`
  aggregate with retrieval surfaces bound as params); `AICallLogWriter.recordOutcome` (validates the
  patch, sets `outcomeAt = now`, unknown call id → warn + no-op, errors logged and swallowed);
  `RagMetricsService` + `computeRagMetrics` + `RETRIEVAL_SURFACES = ["explain","conversation"]` with
  window clamping (default 30, 1–180 days); committed `__tests__/fixtures/golden-set-outcomes.json`
  (9 rows tagged `goldenSetId: "rag-1-v1"`) used to assert exact retrieval-hit-rate 4/6,
  redirect-share 1/7, sample 9, schemaValidRate 8/9; edge tests for empty fixture, outcome-null
  denominator exclusion, non-retrieval-surface hit exclusion and schema rejections.
- Deviations: `sample` is the total number of calls in the window (schemaValidRate = valid/sample),
  while the two outcome rates keep the story's denominators; `redirectCount` counts `redirect = true`
  rows literally per the formula; a validation failure in `recordOutcome` warns + no-ops rather than
  throwing.
- Not done / limitations: live outcome producers (42/43) and the RAG-1 decision (43) are out of 34;
  the cost snapshot exposes these numbers in 34-10.
