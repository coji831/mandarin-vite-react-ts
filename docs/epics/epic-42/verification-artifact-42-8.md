---
purpose: "Epic 42 story 42-8 verification record: retrieval contract and golden-set linkage test results, Explain AC evidence and known gaps"
status: active
last-verified: 2026-12-21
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

| AC                                  | Evidence                                                                                                                                                                                                                                                                                                                                                                       | Status                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| AC1 (retrieval seam)                | Conformance tests in section 1; `ExplainService` consumes `Retriever` through its interface (`modules/assistant/services/ExplainService.ts`).                                                                                                                                                                                                                                  | met                                                                                                                |
| AC2 (no vendor call on known items) | `modules/assistant/__tests__/ExplainService.test.ts` covers cache hit, curated hit and db hit with no gateway call. Phase scope ranks only (story 42-2 ranking tests).                                                                                                                                                                                                         | met (verified in the touched-scope run)                                                                            |
| AC3 (budget, quota, AICallLog)      | 512 budget via `EXPLAIN_MAX_OUTPUT_TOKENS` and `fitExplainToBudget` tests; `IAIQuota.consume` before the vendor call; `AICallLog` row written by the gateway. Outcome columns are written on the explain AICallLog row (gap G4 outcome part closed; goldenSetId open). Quota is checked by `IAIQuota.state` and charged by `IAIQuota.consume` only on success (gap G2 closed). | met (quota charged on success; budget and AICallLog verified; G1 top-1 and G4 goldenSetId are separate open items) |
| AC3 (feedback)                      | `POST /v1/assistant/feedback` accepts and stores a row (story 42-6).                                                                                                                                                                                                                                                                                                           | met per story 42-6                                                                                                 |
| AC4 (FE slot)                       | Mounted in the reader (`ReadersPage.tsx` explainSlot, owner decision A). Lesson surface not in tree (gap G5 partly closed). Level-scaled body delivered (`e30600f7`, unit tests; live level-1 row in story 42-5). Live states: see section 5 G5.                                                                                                                               | met (reader; level-scaled unit-verified)                                                                           |
| AC5 (guest)                         | Guest path test in `ExplainService.test.ts`; guest generation runs under `IAIQuota`.                                                                                                                                                                                                                                                                                           | met for the service; quota-exhausted UI is story 42-9                                                              |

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

- **G1 Top-1 accuracy now measured on seed data (2026-12-20). RAG-1 decided by owner (2026-12-20); live re-measure pending.**
  The Epic 34 fixture holds outcome rows only, so it is not used. The seed set is
  `apps/backend/src/modules/retrieval/__tests__/fixtures/seed-golden-queries.json` (`source` `seed-authored-2026-12-20`,
  40 rows: 36 with an expected content id, 4 expected-none), run through `DeterministicRetriever` by
  `seed-golden-queries.test.ts` over the committed `content/words/words.json` word list (11,092 entries; the query targets are HSK 1 words) with
  CC-CEDICT pinyin converted to tone marks. Measured: **top-1 accuracy 30 of 36 = 83.3%** (asserted floor 30/36);
  **low-confidence rate 17 of 40 = 42.5%** (asserted ceiling 17/40, all rows). The 30% low-confidence threshold of the RAG-1
  rule is met on this seed set, and the 85% top-1 threshold is not, so this seed run alone would trip the gate. Limits: the
  seed is author-chosen from HSK 1 words, not labelled traffic; the pinyin tier is exercised only where CC-CEDICT gives a
  reading; the set is too small for a stable rate (one row is 2.5 points of top-1). The RAG-1 gate cannot be decided
  from live traffic from this artifact.

  **Decision of record (2026-12-20; DECIDED by owner):** Epic 42 keeps the
  deterministic retriever (no embeddings, no pgvector use). The RAG-1 trigger is recorded as MET on the seed data
  (low-confidence 42.5% above 30%; top-1 83.3% below 85%). Re-measure top-1 and low-confidence on live Explain traffic
  before the decision point before Epic 43. The pgvector column reservation (D9) stays.

- **G2 Quota not refunded on generation failure. CLOSED.** `ExplainService` now runs `IAIQuota.state` for headroom
  before the vendor call and `IAIQuota.consume` only after a usable body. A gateway failure, empty body or
  gateway error consumes nothing and writes no cache row (D8 holds; tests in `ExplainService.test.ts`).
- **G3 Explain route answers 429 on quota refusal. CLOSED.** A refusal is the `quota_exhausted` status with HTTP 200
  (`ExplainStatus` in `packages/shared-types`). `assistant-nest.controller.test.ts` pins the 200 contract.
- **G4 Outcome columns and goldenSetId. PARTLY CLOSED.** `ExplainService` writes `retrievalHit` true, `lowConfidence`
  false and `redirect` false through `AICallLogWriter.recordOutcome` on a written explain, with outcome `accepted`.
  `goldenSetId` stays null: the Epic 34 fixture rows carry `goldenSetId` `rag-1-v1` but no content id or query text,
  so no explain request maps to a golden item. Recorded, not invented.
  **CLOSED as by design (epic close, 2026-12-20):** `goldenSetId` marks evaluation rows of the golden set (the Epic 34
  fixture rows). Explain requests are not golden queries, so the field stays null on Explain rows. Rule recorded in
  `story-42-5-explain-service.md`. No code change.
- **G5 Lesson surface and passage subject. PARTLY CLOSED.** The passage subject is closed: the reader explains the
  selected word (`kind` `word`, `contentId` the word id from the word lookup) and mounts `ExplainSlot` inside the reader
  body only while a word is selected; with no selected word the slot does not render. The lesson surface remains
  absent: no lesson detail body exists in this tree (no `lesson` feature or route), so the lesson half of D5 has no
  integration point and stays open.
  **Live review (2026-12-20):** the reader mounts the slot collapsed by default; the trigger shows focus-visible on
  keyboard focus (2px solid outline, 2px offset); expanding reaches the populated state with a Chinese-only body
  (`POST /api/v1/assistant/explain` 200). The loading state renders (`aria-busy`, spinner, skeleton lines) but the
  loading block was 130 px against 273 px populated, a 143 px layout shift on completion.
  **Layout shift closed (2026-12-20):** the expanded panel reserves `var(--sp-size-region-floor)` (spine
  `size.region-floor`, 320 px) in every phase, and a long populated body scrolls inside it. Measured on 是, slot
  section height is 376.39 px in loading and 376.39 px populated (0 px shift); 我 populated is also 376.39 px.
  **Live state review (2026-12-20, no new generation):** populated yes (我, w_00380; `w_00002` is not reachable from any
  passage); empty not reachable in the UI (no tappable glyph without a word id); quota_exhausted yes (生, one request,
  no retry); offline yes (是, network error, "You are offline", one request, no auto-retry); error yes (是, one 503,
  "Explanation unavailable" with Try again). Generated, truncated and candidates are not reachable today.
  **Closure (epic close, 2026-12-20):** empty is CLOSED as unit and Storybook coverage only (no tappable glyph without a
  word id, so the state is not reachable in the UI). Quota exhausted, populated, offline and error are CLOSED, verified live.
  Generated, truncated and candidates are CLOSED as unit and Storybook coverage only: each needs a fresh generation and the
  5/day AI-generation quota is spent today. Re-check item for the next quota window.
  **Live generation (2026-12-21):** verified live through `POST /api/v1/assistant/explain` for a registered test account
  (created through `POST /api/v1/auth/register`). Words `w_00007`, `w_00008` and `w_00009` returned `status` `ok`,
  `source` `generated`, Chinese bodies, `truncated` false. The registered user has its own daily allowance
  (`aicall:<userId>:<date>`); the guest allowance was spent on 2026-12-20.
  **Level-2 live generation (2026-12-21): PASSED.** A fresh registered test account requested `w_00501` (`hskLevel` 2)
  at level 2 through `POST /api/v1/assistant/explain`: `status` ok, `source` generated, Chinese body, `truncated` false.
  **Truncated (2026-12-21): unit-only, owner decision (D13, README).** The reference data is
  far under budget: the longest seed meaning is 579 characters (`content/seed/phase2/words.json`, `w_00186`). Generated
  output is not bounded by the data. `fitExplainToBudget` (`ExplainService.ts:78-95`, called at 198) sets `truncated` only
  when a generation reaches 512 output tokens with no sentence terminator. Truncated is reachable only through an
  overrunning generation and is NOT on the live critical path. Covered by the `ExplainService` truncation tests, including
  the terminator case.
  **Candidates (2026-12-21): retrieval-only in v1 (owner decision, D12); not a user-facing explain state.** The explain
  route takes an exact `contentId`, and a valid id gives a high-confidence exact match (`ExplainService.ts:134-137`).
  Candidates come from the retrieval fallback for free-text queries, which the explain route does not expose. A free-text
  explain entry point is new scope and is not added; it needs owner sign-off.
  **Empty (2026-12-21): API and unit coverage only, not a visible UI state (owner decision, D12).** A tap always resolves
  to a real word id (`ReadersPage.tsx:139-141`, `391-402`; `useWordLookup.ts:15, 42`). The API returns `empty` only on a
  race (`ExplainService.ts:146-149`).
  **Gate 11 state coverage (2026-12-21, decision D12):**

  | State           | Coverage                                                            | Evidence                                               |
  | --------------- | ------------------------------------------------------------------- | ------------------------------------------------------ |
  | populated       | live                                                                | 我, w_00380                                            |
  | loading         | live                                                                | 是 (loading block and layout-shift record, 2026-12-20) |
  | offline         | live                                                                | 是, network error                                      |
  | error           | live                                                                | 是, one 503                                            |
  | quota_exhausted | live                                                                | 生                                                     |
  | generated       | live                                                                | w_00007, w_00008, w_00009 (2026-12-21)                 |
  | level-2 scaling | live                                                                | w_00501, level 2 (2026-12-21)                          |
  | empty           | N/A by user reachability; API and unit tests                        | `ExplainService.test.ts`; `ExplainService.ts:146-149`  |
  | candidates      | N/A by user reachability (retrieval-only in v1); API and unit tests | `DeterministicRetriever.ts`; `ExplainService.test.ts`  |
  | truncated       | unit-only (D13)                                                     | `ExplainService.test.ts` `fitExplainToBudget` cases    |

  **Gate 11 status: PASS (2026-12-21, D13).** The owner accepted truncated as unit-only. Frontend tests run on 2026-12-21: `npx vitest run src/features/explain src/features/readers` in `apps/frontend`, 38 files and 391 tests, all pass (`logs/epic42-d13-fe-tests.log`). The frontend-audit skill sweep itself was not re-run in this commit.
  **Overlap closed (2026-12-20):** the word popover's action row covered the Explain trigger for pointer users.
  Before: `elementFromPoint` at the trigger centre returned the popover's pinyin/gloss block, not the trigger. After
  the slot moved below the action row inside the popover: `elementFromPoint` at the trigger centre returns the trigger
  button (`isTriggerOrDescendant` true). Details in `story-42-7-explain-fe-slot.md`.

- **G6 Grammar resolves to empty in v1. CLOSED.** `DeterministicRetriever` resolves kind `grammar` through
  `GrammarContentRepository` (content_id, then fuzzy and BM25 over name and structure), so grammar items reach the
  `db` step. Tests in `DeterministicRetriever.grammar.test.ts` and `GrammarContentRepository.test.ts`.

- **G7 Explain body is English, not L2-only. CLOSED (2026-12-20).** The epic's L2-only rule requires target-language
  definitions. The `explain` prompt v1 (`apps/backend/src/prompts/explain/v1.ts`) now asks for Simplified Chinese only
  and forbids a first-language translation or English gloss. Verification: `npx vitest run src/prompts src/modules/assistant`
  (backend) pass, 91 of 91 across 7 files, including the pinned-instruction test in `prompts.test.ts`. Live:
  `POST /api/v1/assistant/explain` `{"contentId":"w_00002","kind":"word","level":1}` returned `source` `generated` with a
  Chinese body. `w_00001` returned a cached English row written before the fix, so it does not exercise the prompt.
  Tracked in `story-42-5-explain-service.md`.
- **Live explain verification (2026-12-20, after the migration in story 42-4 was applied):** explain returns `status` `ok`,
  `source` `generated`; a repeat call returns `source` `cache`. The earlier `table public.ExplainCache does not exist`
  failure is closed (migration applied with `prisma migrate deploy` to `neondb`).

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
