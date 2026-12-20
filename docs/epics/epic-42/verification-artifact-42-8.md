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

| AC                                  | Evidence                                                                                                                                                                                                                                                                                                                                                                       | Status                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| AC1 (retrieval seam)                | Conformance tests in section 1; `ExplainService` consumes `Retriever` through its interface (`modules/assistant/services/ExplainService.ts`).                                                                                                                                                                                                                                  | met                                                   |
| AC2 (no vendor call on known items) | `modules/assistant/__tests__/ExplainService.test.ts` covers cache hit, curated hit and db hit with no gateway call. Phase scope ranks only (story 42-2 ranking tests).                                                                                                                                                                                                         | met (verified in the touched-scope run)               |
| AC3 (budget, quota, AICallLog)      | 512 budget via `EXPLAIN_MAX_OUTPUT_TOKENS` and `fitExplainToBudget` tests; `IAIQuota.consume` before the vendor call; `AICallLog` row written by the gateway. Outcome columns are written on the explain AICallLog row (gap G4 outcome part closed; goldenSetId open). Quota is checked by `IAIQuota.state` and charged by `IAIQuota.consume` only on success (gap G2 closed). | partial (G1, G4 goldenSetId, G5 open)                 |
| AC3 (feedback)                      | `POST /v1/assistant/feedback` accepts and stores a row (story 42-6).                                                                                                                                                                                                                                                                                                           | met per story 42-6                                    |
| AC4 (FE slot)                       | Lesson surface not integrated, reading passage not mapped (gap G5).                                                                                                                                                                                                                                                                                                            | partial                                               |
| AC5 (guest)                         | Guest path test in `ExplainService.test.ts`; guest generation runs under `IAIQuota`.                                                                                                                                                                                                                                                                                           | met for the service; quota-exhausted UI is story 42-9 |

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
- **G2 Quota not refunded on generation failure. CLOSED.** `ExplainService` now runs `IAIQuota.state` for headroom
  before the vendor call and `IAIQuota.consume` only after a usable body. A gateway failure, empty body or
  gateway error consumes nothing and writes no cache row (D8 holds; tests in `ExplainService.test.ts`).
- **G3 Explain route answers 429 on quota refusal. CLOSED.** A refusal is the `quota_exhausted` status with HTTP 200
  (`ExplainStatus` in `packages/shared-types`). `assistant-nest.controller.test.ts` pins the 200 contract.
- **G4 Outcome columns and goldenSetId. PARTLY CLOSED.** `ExplainService` writes `retrievalHit` true, `lowConfidence`
  false and `redirect` false through `AICallLogWriter.recordOutcome` on a written explain, with outcome `accepted`.
  `goldenSetId` stays null: the Epic 34 fixture rows carry `goldenSetId` `rag-1-v1` but no content id or query text,
  so no explain request maps to a golden item. Recorded, not invented.
- **G5 Lesson surface and passage subject. PARTLY CLOSED.** The passage subject is closed: the reader explains the
  selected word (`kind` `word`, `contentId` the word id from the word lookup) and mounts `ExplainSlot` inside the reader
  body only while a word is selected; with no selected word the slot does not render. The lesson surface remains
  absent: no lesson detail body exists in this tree (no `lesson` feature or route), so the lesson half of D5 has no
  integration point and stays open.
- **G6 Grammar resolves to empty in v1. CLOSED.** `DeterministicRetriever` resolves kind `grammar` through
  `GrammarContentRepository` (content_id, then fuzzy and BM25 over name and structure), so grammar items reach the
  `db` step. Tests in `DeterministicRetriever.grammar.test.ts` and `GrammarContentRepository.test.ts`.

## 6. Close-time note (2026-12-20)

- **Live mount:** `ExplainSlot` has no live mount in any surface. A grep of `apps/frontend/src` finds no importer of
  `ExplainSlot` outside `features/explain`, so AC4 is not met at close. The epic record keeps AC4 unticked.
- **G2 vs D8:** closed in the epic 42 fix commit. Quota is charged on success only, matching D8. AC3 in `README.md` is
  left for the owner to tick; the README is outside this change set.
- **Fix-run commands (epic 42 fix commit):** `npm run typecheck --workspace=@mandarin/backend` exit 0; `npm run build`
  exit 0; `npm run format:check` exit 0; eslint on the touched backend paths exit 0; backend vitest scope (assistant,
  prompts, ai, retrieval, rate-limit test) 39 files, 348 tests pass; `npm run test:full` non-frontend suites 250 files,
  2595 tests pass. One frontend file, `WordPopover.test.tsx`, failed once under full-suite load (1 of 1999 tests) and
  passes 26 of 26 when run alone. `npm run check:commit-message` runs after the commit lands (gate 21 reads history).
- **Not closed here:** G1 (top-1 needs a labelled retrieval set) and G5 (lesson surface and passage subject, frontend
  and story 42-7 scope). The Chromatic gate is the one gate the owner has left open.
