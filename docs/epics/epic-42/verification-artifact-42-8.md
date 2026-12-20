---
purpose: "Epic 42 story 42-8 verification record: retrieval contract and golden-set linkage test results, Explain AC evidence and known gaps"
status: active
last-verified: 2026-12-20
type: implementation
---

# Verification artifact 42-8

A record of measured results and the commands that produced them. Numbers come from the committed
Epic 34 fixture `apps/backend/src/modules/ai/__tests__/fixtures/golden-set-outcomes.json` (goldenSetId `rag-1-v1`).

## 1. Retrieval contract test

| Test file                                                                              | Test                                                                 | Result |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------ |
| `apps/backend/src/modules/retrieval/services/__tests__/DeterministicRetriever.test.ts` | satisfies the Retriever interface at the type level                  | pass   |
| same                                                                                   | returns an empty result with confidence none when no content matches | pass   |
| same                                                                                   | returns the empty result for an empty query text                     | pass   |

The conformance test is the link for AC1: `DeterministicRetriever` is assigned to a `Retriever`-typed binding
and the empty-result contract holds. The exact and fallback tiers are covered by the story 42-2 and 42-3 tests,
run again inside the touched-scope sweep below.

## 2. Golden-set linkage test

File: `apps/backend/src/modules/ai/__tests__/golden-set-linkage.test.ts` (4 tests, all pass).

| Measure             | Surfaces                                                   | Numerator                                                                    | Denominator | Value                     |
| ------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------- | ------------------------- |
| Low-confidence rate | explain, conversation (rows with `lowConfidence` non-null) | 2 (`gs-explain-3`, `gs-conversation-4`)                                      | 5           | 40.0%                     |
| Retrieval-hit rate  | explain, conversation (rows with `retrievalHit` non-null)  | 4 (`gs-explain-1`, `gs-explain-2`, `gs-conversation-5`, `gs-conversation-8`) | 6           | 66.7%                     |
| Top-1 accuracy      | n/a                                                        | not measurable                                                               | n/a         | not recorded (see gap G1) |

The fixture has 9 rows, all tagged `rag-1-v1`. Non-retrieval rows (`gs-mnemonics-6`, `gs-quiz-feedback-9`) are excluded from both rates.

RAG-1 gate (epic rule): the gate trips on top-1 below 85% or at least 30% low-confidence turns. The
low-confidence figure above meets the 30% threshold on this fixture. The top-1 leg cannot be evaluated, so this
artifact does not make the gate decision; it passes the numbers to the owner. The sample is 5 measured turns,
so the figure is not a live rate.

## 3. Explain AC evidence (story 42-5 and 42-6 contracts)

| AC                                  | Evidence                                                                                                                                                                                                | Status                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| AC1 (retrieval seam)                | Conformance tests in section 1; `ExplainService` consumes `Retriever` through its interface (`modules/assistant/services/ExplainService.ts`).                                                           | met                                                   |
| AC2 (no vendor call on known items) | `modules/assistant/__tests__/ExplainService.test.ts` covers cache hit, curated hit and db hit with no gateway call. Phase scope ranks only (story 42-2 ranking tests).                                  | met (verified in the touched-scope run)               |
| AC3 (budget, quota, AICallLog)      | 512 budget via `EXPLAIN_MAX_OUTPUT_TOKENS` and `fitExplainToBudget` tests; `IAIQuota.consume` before the vendor call; `AICallLog` row written by the gateway. Outcome columns are not written (gap G4). | partial (see G2, G4)                                  |
| AC3 (feedback)                      | `POST /v1/assistant/feedback` accepts and stores a row (story 42-6).                                                                                                                                    | met per story 42-6                                    |
| AC4 (FE slot)                       | Lesson surface not integrated, reading passage not mapped (gap G5).                                                                                                                                     | partial                                               |
| AC5 (guest)                         | Guest path test in `ExplainService.test.ts`; guest generation runs under `IAIQuota`.                                                                                                                    | met for the service; quota-exhausted UI is story 42-9 |

## 4. Commands and results

Run from the repo root unless noted. Results are the exit codes and summary lines observed in this session.

| Command                                                                                                                                                                                   | Result                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` (`tsc --noEmit`)                                                                                                                        | exit 0                                                                                                                                       |
| `npx vitest run src/modules/ai src/modules/retrieval src/modules/assistant` (in `apps/backend`)                                                                                           | 31 files, 279 tests, all pass                                                                                                                |
| `npx vitest run src/modules/ai/__tests__/golden-set-linkage.test.ts src/modules/ai/__tests__/rag-metrics.service.test.ts src/modules/retrieval src/modules/assistant` (in `apps/backend`) | 8 files, 78 tests, 1 failure that was fixed in this story (expectation on non-retrieval surfaces); rerun of the golden-set file: 4 of 4 pass |
| `npx eslint src/modules/ai/__tests__/golden-set-linkage.test.ts src/modules/retrieval src/modules/assistant` (in `apps/backend`)                                                          | exit 0                                                                                                                                       |
| `npm run format:check`                                                                                                                                                                    | exit 0, "All matched files use Prettier code style!"                                                                                         |
| `npx prettier --check` on the new test file and the story doc                                                                                                                             | pass                                                                                                                                         |
| `npm run check:commit-message`                                                                                                                                                            | exit 0 (covers commits up to HEAD before this commit)                                                                                        |

Not run in this story: `npm run build` (Tier 1 row 4, frontend workspace build), `npm run test:full` (Tier 2 row 6), `npm run lint`
across both workspaces, and `npm run check:system-map` / `check:doc-links`. No claim is made for these gates.

## 5. Known gaps

- **G1 Top-1 accuracy not measured.** The Epic 34 fixture holds outcome rows only (no query text, no expected content
  id), so `DeterministicRetriever` cannot be run over it. Top-1 must come from a labelled retrieval set, which this
  story does not author (golden-set authoring is Epic 34's). The RAG-1 gate cannot be decided from this artifact.
- **G2 Quota not refunded on generation failure.** `ExplainService` calls `IAIQuota.consume` before the vendor call.
  `IAIQuota` has no release or record method, so a gateway failure or an empty body consumes the quota and writes no
  cache row (story 42-5 limitations; epic 42 README D8). Deferred to the architect.
- **G3 Explain route answers 429 on quota refusal.** `toQuotaHttpException` throws a 429 `HttpException`, pinned by
  `assistant-nest.controller.test.ts` ("passes a quota refusal through unchanged so the route answers 429"). The
  response is not an `ExplainStatus` value, because `ExplainStatus` is `ok | candidates | empty`.
- **G4 Outcome columns and goldenSetId not written by Explain.** `ExplainService` has no `AICallLogWriter` dependency
  and never calls `recordOutcome`, so `retrievalHit`, `lowConfidence`, `redirect` and `goldenSetId` stay null on Explain
  rows. Story 42-8's AC does not require them. Writing them needs an outcome value this story does not own, and the
  shared-types contract is unchanged here. Recorded, not invented.
- **G5 Lesson surface and passage subject.** No lesson detail body exists in this tree, so the lesson half of D5 has no
  integration point. `ReadersPage` does not pass `explainSlot`, and the explain backend accepts only `word` or `grammar`
  subjects, so a reading passage has no subject mapping (story 42-7 limitations).
- **G6 Grammar resolves to empty in v1.** The retriever returns no hits for kind `grammar`, so grammar items return
  `empty` before the `db` step (story 42-5 limitations).

## 6. Close-time note (2026-12-20)

- **Live mount:** `ExplainSlot` has no live mount in any surface. A grep of `apps/frontend/src` finds no importer of
  `ExplainSlot` outside `features/explain`, so AC4 is not met at close. The epic record keeps AC4 unticked.
- **G2 vs D8:** the quota gap above contradicts the D8 decision ("records usage only on success"). AC3 stays unticked in
  `README.md` for this reason.
