---
purpose: "Epic 42 pack — Assistant Explain + Deterministic Retrieval Seam: modules/retrieval (Retriever, PhaseScope, DeterministicRetriever), cache-first Explain chain, report-a-mistake feedback, Explain slot in lesson and reading detail"
status: completed
last-verified: 2026-12-21
type: planning
---

# Epic 42: Assistant Explain + Deterministic Retrieval Seam

**Status:** completed (closed 2026-12-21, decision D13). Nine stories completed on `epic-42-assistant-explain`. All five AC boxes are ticked and match the amended AC. Tier 2 gate 11 is PASS (2026-12-21, D13). Decision D12 (2026-12-21) scopes live coverage: empty and candidates are API and unit coverage, not visible UI states; truncated is unit-only (D13); the level-2 live generation passed. The binding text is [`docs/planning/epics/epic-42.md`](../../planning/epics/epic-42.md), which wins on conflict. Tier 1 (`quality-gates` rows 1-5, 21) on every change; Tier 2 at close. Blocks 43 and 44; 48 is the release gate.

## Goal

Ship Assistant Slot 1 (Explain) on a first-class deterministic retrieval module: cache-first, phase-scoped as a ranking signal, no embeddings. Explain text is served from curated content, then the explain cache, then shared database rows, and generated through the AI gateway only on a miss. Epics 43 and 44 consume the retrieval seam without redeclaring it.

## Scope

**In:**

- **Retrieval module (C14):** `apps/backend/src/modules/retrieval` exposes the `Retriever` interface, the `DeterministicRetriever` implementation (match order: content_id, then glyph, then pinyin, then NFKC-normalised fuzzy, then BM25), the `PhaseScope` ranking filter, and a low-confidence candidate fallback. Retriever types stay internal to this module (D10).
- **Explain chain:** curated, then `ExplainCache`, then shared database rows, then generation via the `explain` task of `IAIGateway` (`apps/backend/src/modules/ai/gateway/ai-gateway.ts`; `"explain"` is in `AI_TASKS` at `apps/backend/src/modules/ai/types/ai-tasks.ts`). Per-turn budget of 512 output tokens (D7).
- **Quota:** generation checks `IAIQuota` before the vendor call and records usage only on success; cache and curated hits never call `IAIQuota` (D8). Explain generation counts in the 5/day AI-generation bucket through Epic 34's single `AICallLog`-backed counter. No Epic 42-local cap.
- **Feedback:** `POST /v1/assistant/feedback` "report a mistake", authenticated only (D4).
- Edge states: guest (cache and DB first, demo quota on generation, disabled feedback with sign-in prompt), empty (`status: "empty"`), error (no quota consumed, D8), loading (skeleton with `aria-busy`), offline (offline state, report affordance disabled).
- **Explain UI:** one `ExplainSlot` feature component and hook in the lesson and reading `detail` bodies, collapsed into the Focus chrome (D5). Design note below.
- **Golden-set and outcome linkage tests** ride Epic 34's M2 golden-set authoring (S15 in the epic file).

**Out:**

- Conversation SSE: Epic 43.
- Suggestions: Epic 39.
- Guardian content and daily plan: Epic 44.
- RAG vector retrieval and embeddings: satellite, not named in the epic file. Only the pgvector column is reserved (`apps/backend/prisma/schema.prisma:492`, empty until the RAG-1 gate). Embeddings wait for the RAG-1 gate (see Deferrals).
- Autonomous agent: satellite, not named in the epic file.
- Decline-and-redirect on phase scope: not v1 (D2; the epic's AC2 bans it).
- Review and quiz Focus surfaces for the Explain slot: not v1 (D5).

**Decisions (owner delegated; the recommended default is recorded for each, 2026-12-20):**

- _D1_ Explain cache is a new Prisma table `ExplainCache`. No Redis in v1.
- _D2_ `PhaseScope` is a ranking signal only. No decline-and-redirect in v1.
- _D3_ Route is `POST /v1/assistant/explain`.
- _D4_ Feedback is authenticated only. Guests see a disabled affordance with a sign-in prompt.
- _D5_ Surfaces are lesson and reading `detail` bodies only.
- _D6_ "Level-scaled" means the item's HSK level (`WordHskLevel` / `GrammarPattern.hskLevel`), with vocabulary kept inside HSK 1-2.
- _D7_ 512-token budget via `maxOutputTokens`, plus sentence-boundary truncation that sets a `truncated` flag.
- _D8_ Cache and curated hits never call `IAIQuota`; generation checks `IAIQuota` before the vendor call and records usage only on success.
- _D9_ **Override of the recommendation list:** the pgvector column reservation stays, as the epic file states ("PinyinPal reserves the pgvector column only"). It is not dropped. The epic file wins.
- _D10_ Retriever types are internal to `modules/retrieval`. Explain DTOs live in `packages/shared-types`.
- _D11_ **AC4 wording (owner decision A, 2026-12-20).** Commit `7c3f0c65` changed item 4 of the binding AC list in `docs/planning/epics/epic-42.md` to name the reader as the AC4 surface (the reader is the only live surface in this tree; no lesson detail surface exists). This entry is the owner acknowledgement the epic-file rule requires. No other change to the binding text was made, and none is made by this close.
- _D12_ **Live coverage scope (owner decisions, 2026-12-21).** (1) Empty: API-plus-unit coverage, not a visible UI state. A tap always resolves to a real word id (`ReadersPage.tsx:139-141`, `391-402`; `useWordLookup.ts:15, 42`); the API returns `empty` only on a race (`ExplainService.ts:146-149`). Visible-empty AC wording is removed. (2) Candidates: retrieval-only in v1, not a user-facing explain state. The explain route takes an exact `contentId`; a valid id gives a high-confidence match (`DeterministicRetriever.ts`, `ExplainService.ts:134-137`). Narrowed AC wording. A free-text explain entry point is NEW SCOPE and is NOT added; it needs owner sign-off. (3) Truncated: unit-tested. Live reachability: the longest seed meaning is 579 characters (`content/seed/phase2/words.json`, `w_00186`, measured 2026-12-21), far under budget. Generated output is not bounded by the data: `fitExplainToBudget` (`ExplainService.ts:78-95`, called at 198) sets `truncated` when a generation reaches 512 output tokens with no sentence terminator. Truncated is NOT on the live critical path. Decided as unit-only by D13. (4) Level-2 live generation: REQUIRED critical-path check, PASSED 2026-12-21 for `w_00501` (hskLevel 2, level 2): `status` ok, `source` generated, Chinese body, `truncated` false. (5) Gate 11: NOT PASS until the owner confirms decision (3) (promote truncated, or accept unit-only) and this AC amendment is recorded. Superseded by D13 (gate 11 PASS). The planning epic text (`docs/planning/epics/epic-42.md`) is superseded for these points and is not edited.
- _D13_ **Truncated: unit only (owner decision, 2026-12-21).** Truncated is not on the live critical path and is not promoted to a live check. Honest note: truncated is reachable only when a generation overruns the 512-token budget (`fitExplainToBudget`, `ExplainService.ts`); the reference data and the short L2 generations do not reach it. Covered by unit tests: the `fitExplainToBudget` cases in `apps/backend/src/modules/assistant/__tests__/ExplainService.test.ts` (under-budget, boundary cut, no-boundary flag, at-budget terminator, Chinese terminator, trailing terminator kept). With D12, the live critical path is complete; gate 11 is PASS on the state table in `verification-artifact-42-8.md` section 5 and the frontend test run recorded there.

**Premise re-measured 2026-12-20.** These replace the epic file's "not yet in tree" notes; the epic body is unchanged.

- Epic 34 is completed (`docs/planning/epics/epic-34.md` front-matter `epic-status: completed`).
- `IAIQuota` exists in `packages/shared-types/src/index.ts:640-645`, implemented by `QuotaService` (`apps/backend/src/modules/ai/services/quota.service.ts:122`).
- `AICallLog` exists in `apps/backend/prisma/schema.prisma:1174-1209`.
- `getStudiedSet` and `isMastered` exist in `packages/shared-constants/src/mastery.js` (lines 27 and 57). They are imported, never redeclared.
- Not in tree, as expected: `modules/retrieval`, `ExplainCache`, `AssistantFeedback`, any `/v1/assistant/*` entry in `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`), and `ExplainSlot` in `.github/component-registry.json`. _(Superseded 2026-12-20: all of these now exist; the entries are kept as the premise record.)_

**Interpretation notes (open for the owner):**

- The phase-metadata fields `PhaseScope` reads are `hskLevel` and `grammarPhase` (recommended by the epic file's BR pre-answers). Epic 27 added no word-level phase column. `GrammarPattern.phase` (`schema.prisma:941`), `PhaseGate.currentPhase` (`:292`) and `PHASE_CONFIGS` (`apps/frontend/src/features/quiz/engine/PhaseStrategyRegistry.ts:41`) are the existing sources.

## Seam contracts

The types, routes and events this epic owns. A consumer never needs this epic's code. Consumers (43, 44) inject an in-memory fake of `Retriever` in their tests.

- `PhaseScope` — `{ hskLevel?: number; grammarPhase?: string }` — ranking filter only, no lock. Lives in `modules/retrieval`. Consumed by 43, 44.
- `RetrievalQuery` — `{ text: string; kind: string; scope: PhaseScope; limit: number }` — input to `Retriever.retrieve`. Consumed by 43, 44.
- `RetrievalHit` — `{ contentId: string; kind: string; score: number; matchedBy: "content_id" | "glyph" | "pinyin" | "fuzzy_nfkc" | "bm25" }` — Consumed by 43, 44.
- `RetrievalResult` — `{ hits: RetrievalHit[]; confidence: "high" | "low" | "none"; candidates: RetrievalHit[] }` — Consumed by 43, 44.
- `Retriever` — `interface Retriever { retrieve(q: RetrievalQuery): Promise<RetrievalResult> }` — exported from `modules/retrieval`. `DeterministicRetriever` is the v1 implementation; a hybrid is a new implementation behind this interface, not a rewrite. Consumed by 43, 44.
- `ExplainRequest` — `{ contentId: string; kind: string; level: number }` — `packages/shared-types`. Body of `POST /v1/assistant/explain` (D3). Consumed by the FE slot (story 42-7).
- `ExplainResponse` — `{ status: "ok" | "candidates" | "empty" | "quota_exhausted"; source?: "curated" | "cache" | "db" | "generated"; body?: string; truncated?: boolean; candidates?: RetrievalHit[]; explainId?: string }` — `packages/shared-types` (`ExplainResponse` at `packages/shared-types/src/index.ts:858`). Consumed by the FE slot. The `quota` field from the first draft was removed in `48c2b2f7`.
- `FeedbackRequest` — `{ explainId: string; note?: string }` — `packages/shared-types`. Body of `POST /v1/assistant/feedback` (authenticated, D4). Consumed by the FE slot.
- `POST /v1/assistant/explain` — new route; `ROUTE_PATTERNS.assistantExplain` in `packages/shared-constants/src/index.js`. Consumed by the FE slot.
- `POST /v1/assistant/feedback` — new route; `ROUTE_PATTERNS.assistantFeedback` in `packages/shared-constants/src/index.js`. Consumed by the FE slot.
- `ExplainCache` — Prisma model (new, 42-4). Keyed by `contentId`, `kind`, `level`; stores the generated `body`, `truncated`, and timestamps. Written only by the explain service (42-5). Consumed by 42-5.
- `AssistantFeedback` — Prisma model (new, 42-4). Fields: `explainId`, `userId`, `note`, `createdAt`. Written by 42-6.

## Stories

| #    | Story                                                                | Status    | Commit   |
| ---- | -------------------------------------------------------------------- | --------- | -------- |
| 42-1 | Retrieval module skeleton and conformance test                       | completed | cc2b3863 |
| 42-2 | Exact tiers (content_id, glyph, pinyin, NFKC) and PhaseScope ranking | completed | 18daffd4 |
| 42-3 | Fuzzy and BM25 tiers and candidate fallback                          | completed | 21df3db7 |
| 42-4 | Prisma migration: ExplainCache and AssistantFeedback                 | completed | 469635f8 |
| 42-5 | Explain service: curated, cache, db, generate via IAIGateway         | completed | 8a9dd4e0 |
| 42-6 | POST /v1/assistant/feedback, ROUTE_PATTERNS, validation              | completed | 48a29ca7 |
| 42-7 | Explain FE slot (lesson and reading detail)                          | completed | 0ce6bb0e |
| 42-8 | Golden-set and outcome linkage tests + verification artifact         | completed | 75b40912 |
| 42-9 | Edge-state sweep                                                     | completed | 7d4f6034 |

Plan pack commit: `3203a95e`. Code review: APPROVED, no blocking defects. Re-close fixes after the first close: `48c2b2f7` (backend gaps), `ceff9d70` (frontend gaps, reader mount), `7c3f0c65` (AC4 wording), `4e05d63e` (seed golden set and top-1 measurement).

Build order: 42-1 then (42-2 || 42-4) then 42-3, then 42-5, then (42-6 || 42-7), then 42-8, then 42-9.

## Acceptance criteria

- [x] AC1 (BE): `modules/retrieval` exports `Retriever` and `PhaseScope`, and `DeterministicRetriever` passes the conformance test that it satisfies `Retriever`. Verified by the contract test in 42-1 and 42-8. The Explain service consumes it through the interface.
- [x] AC2 (BE): Explain returns curated or cached content first and makes no Gemini or vendor call for known items; generation runs only on a cache miss. Phase scope ranks and limits content and never locks it. Verified by the Explain service test in 42-5 (no vendor call on curated or cache hit) and the ranking test in 42-2.
- [x] AC3 (BE): The 512-token per-turn budget is enforced (`maxOutputTokens` plus truncation with the `truncated` flag). Generation counts through `IAIQuota` and is recorded in `AICallLog`; cache and curated hits do not call `IAIQuota`. `POST /v1/assistant/feedback` accepts and stores a row. Verified in 42-5 and 42-6.
- [x] AC4 (FE): the Explain slot renders in the reader (lesson/reading `detail` body; the reader is the live surface in this tree — no lesson detail surface exists), level-scaled, collapsed into the Focus chrome. Verified by the 42-7 story tests, the live review in `story-42-7-explain-fe-slot.md` and `verification-artifact-42-8.md` G5, and the Storybook component surface. _(2026-12-20, owner decision A: reader accepted as the AC4 surface; see D11.)_ _(2026-12-20, level-scaled part delivered in `e30600f7`: `ExplainPromptInput` carries the request `level`, prompt v1 states the HSK level and keeps vocabulary inside HSK 1-2; unit-tested. A live level-2 generation is a re-check item for the next quota window.)_
- [x] AC5 (guest): cache and DB reads come first; on a cache miss, guest generation runs under the L5 demo quota through `IAIQuota` (not reads-only). Verified by the guest path test in 42-5 and the quota-exhausted state in 42-9.

**AC amendment (2026-12-21, D12; owner decisions):** the planning epic text is superseded for these points, and `docs/planning/epics/epic-42.md` is not edited.

- AC4 (empty): the state is API and unit coverage, not a visible UI state. Any visible-empty wording is removed.
- AC4 (candidates): retrieval-only in v1, not a user-facing explain state. A free-text explain entry is new scope and is not added.
- AC4 (truncated): unit-only, decided by D13 (2026-12-21); not on the live critical path.
- The story-level AC wording in `story-42-7-explain-fe-slot.md` is amended to match.

**AC close evidence (re-close 2026-12-20):**

- AC3 `[x]`: quota is charged on success only. `ExplainService.generate` calls `IAIQuota.state` for headroom, then `gateway.generate`, then `IAIQuota.consume` (`apps/backend/src/modules/assistant/services/ExplainService.ts`, lines 154-194). Tests in `apps/backend/src/modules/assistant/__tests__/ExplainService.test.ts`: "generates on a miss: checks headroom, calls the vendor, consumes on success and persists the row" (line 314); "consumes nothing and writes no row when the gateway fails" (line 431); "consumes nothing and writes no row when the model body is empty" (line 442). Budget: `EXPLAIN_MAX_OUTPUT_TOKENS = 512` and `fitExplainToBudget` tests (lines 603-640), including the at-budget terminator case (line 625). Feedback stores a row (42-6; `AssistantFeedbackService.test.ts`).
- AC4 `[x]` (close 2026-12-20): the slot is mounted in the reader (`apps/frontend/src/pages/learn/readers/ReadersPage.tsx`, the `explainSlot` prop, collapsed by default), and the reader is accepted as the surface (D11). The level-scaled part is delivered in `e30600f7` (`apps/backend/src/prompts/explain/v1.ts`; `ExplainService.ts` passes `request.level`; unit tests in `prompts.test.ts` and `ExplainService.test.ts`). Live: `story-42-5-explain-service.md` records a level-1 generation on `w_00002` with a Chinese body; that row's provenance conflicts with a note in the same story and is a re-check item. Level-2 live: passed 2026-12-21 (`w_00501`, level 2, `status` ok, `source` generated, Chinese body, `truncated` false; D12).

## Deferrals

- Conversation SSE -> epic 43 (consumer of this seam).
- Suggestions -> epic 39 (the old 32 suggestion surface).
- Guardian content and daily plan -> epic 44.
- RAG vector retrieval and embeddings -> satellite, not named in the epic file (the pgvector column is reserved; embeddings wait for the RAG-1 gate: golden-set top-1 below 85% or at least 30% low-confidence turns).
- Autonomous agent -> satellite, not named in the epic file.
- Decline-and-redirect on phase scope -> not v1 (D2; AC2 bans it).
- Review and quiz Focus-surface Explain -> not v1 (D5).
- Lesson detail surface for the Explain slot -> not in this tree (no lesson detail surface exists; D11).

**Known findings (re-close status, 2026-12-20; none is silently closed):**

- Cross-feature import of `AuthContext` from `features/explain/ExplainSlot.tsx`: CLOSED in `ceff9d70` (the slot imports `features/auth`).
- `truncated` flag set when the body already ends on a sentence terminator at the budget: CLOSED in `48c2b2f7` (`fitExplainToBudget`; tests at `ExplainService.test.ts` lines 625-631).
- No unit tests for `AssistantFeedbackService` and the three assistant repositories: CLOSED in `48c2b2f7` (`services/__tests__/AssistantFeedbackService.test.ts`; `repositories/__tests__/AssistantFeedbackRepository.test.ts`, `ExplainCacheRepository.test.ts`, `ExplainSubjectRepository.test.ts`). The `ExplainSlot` container had no unit test file of its own; the mount is covered by `apps/frontend/src/pages/learn/readers/__tests__/ReadersPage.explainSlot.test.tsx`. CLOSED (MEDIUM): `apps/frontend/src/features/explain/__tests__/ExplainSlot.test.tsx` (4 tests: collapsed trigger, guest auth state reaches the view with report disabled, subject change resets state, no network call until expanded; passing on 2026-12-20).
- Dead `ExplainResponse.quota` field: CLOSED (absent from `packages/shared-types/src/index.ts:858`).
- `ExplainSlot` component-registry `importPath`: CLOSED in `ceff9d70` (`.github/component-registry.json` now reads `features/explain/ExplainSlot.tsx`).
- `ExplainPromptOutput` imported past the prompts barrel: CLOSED (`ExplainService.ts` imports from `../../../prompts/index.js`).
- `POST /v1/assistant/feedback` has no rate limit: CLOSED in `48c2b2f7` (`ASSISTANT_FEEDBACK_LIMITER_CONFIG`, 10 requests per minute per IP, mounted at `apps/backend/src/nest/configure-app.ts:101`; test `rate-limit-assistant-feedback.test.ts`).
- Quota consumed before the vendor call and not released on failure (G2, D8 mismatch): CLOSED in `48c2b2f7` (consume after a successful generation; tests above).
- Frontend 429 from a quota refusal is not mapped on the toggle path: CLOSED. A quota refusal is `status: "quota_exhausted"` with HTTP 200; `classifyExplainError` maps 429 to `error` (`useExplain.test.tsx` lines 102 and 218).
- `ExplainSlot` has no live mount in any surface: CLOSED for the reader in `ceff9d70` (`ReadersPage.tsx`). The lesson surface is not in the tree (Deferrals).
- Top-1 retrieval accuracy: MEASURED on the seed set at 30 of 36 (83.3%), below the 85% RAG-1 threshold; low-confidence 17 of 40 (42.5%), above the 30% threshold. The RAG-1 trigger is recorded as MET on seed data. DECIDED by owner (2026-12-20): Epic 42 keeps the deterministic retriever (no embeddings, no pgvector use). The RAG-1 trigger is recorded as MET on the seed set (top-1 30/36 = 83.3% below 85%; low-confidence 17/40 = 42.5% above 30%). Live re-measure on Explain traffic before the decision point before Epic 43. The pgvector column reservation (D9) stays.
- `goldenSetId` is null on Explain rows: CLOSED as by design (2026-12-20). `goldenSetId` marks evaluation rows of the golden set (Epic 34 fixture rows); Explain requests are not golden queries, so the field stays null. Rule recorded in `story-42-5-explain-service.md` and `verification-artifact-42-8.md` G4.
- Explain body in the target language (L2-only): CLOSED in `3d278b07` (`apps/backend/src/prompts/explain/v1.ts`; test in `prompts.test.ts`).
- Layout shift when the slot opens: CLOSED in `44ec240f` (reserved slot height; `ExplainSlotView.css`).
- HSK-level scaling in the explain prompt: CLOSED (2026-12-20, `e30600f7`). `ExplainPromptInput` now carries `level`, passed from the request by `ExplainService`; prompt v1 states the level and keeps vocabulary inside HSK 1-2. Unit-tested. Live level-1 row recorded in story 42-5 (provenance resolved there: a cache hit today); live level-2 generation is a re-check item for the next quota window.
- Live browser states (epic close 2026-12-20): CLOSED for quota exhausted, populated, offline and error (verified live, `story-42-7-explain-fe-slot.md`). Empty: CLOSED as unit and Storybook coverage only, because it is not reachable in the UI (no tappable glyph without a word id). Generated, truncated and candidates: CLOSED as unit and Storybook coverage only, because each needs a fresh generation and the quota is spent. Re-check item for the next quota window. Truncated is unit-only by D13; the other unit-only states are covered by D12. Gate 11 PASS is recorded under Verification.

Live record (2026-12-21): the generated state was verified live through `POST /api/v1/assistant/explain` for a registered test account (created through `POST /api/v1/auth/register`, then logged in). Words `w_00007`, `w_00008` and `w_00009` returned `status` `ok`, `source` `generated`, Chinese bodies and `truncated` false. Registered users have their own daily allowance (`aicall:<userId>:<date>`); the guest allowance was spent on 2026-12-20. Truncated is unit-tested only (`ExplainService` truncation tests, including the terminator case): the 512-token budget is not reached by short L2 definitions with the current prompts, so the route cannot produce it. Candidates is unit and Storybook covered only: `POST /api/v1/assistant/explain` takes an exact `contentId`; a valid id returns a high-confidence exact match and an unknown id returns empty. Candidates come from the retrieval fallback for free-text queries, which the explain route does not expose.

- Chromatic visual regression: SKIPPED by owner decision (the only gate allowed to stay skipped).

## Verification (at close)

Final close run 2026-12-20 on branch `epic-42-assistant-explain`, code HEAD `0ae0da8b`. The close edits in this commit are docs only. Tier 2 rows 6-20 re-run except Chromatic (owner skip). Raw logs: `logs/epic42-close-*.log`, produced by `logs/epic42-close-gates.sh`. Gate 11 was not re-run in this close. A row is not claimed unless it ran.

Gate table (Tier 2, final close):

| Gate                       | Command                                                                                                                              | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 6 Full tests               | `npm run test:full`                                                                                                                  | PASS, exit 0. Backend 251 files / 2603 tests; frontend 256 files / 2012 tests (`logs/epic42-close-g06-test-full.log`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 7 Story tests + ledgers    | `npm run test-storybook --workspace=@mandarin/frontend`; `check:registry-stories`; `check:module-boundaries`; `check:page-inventory` | PASS, all exit 0. Storybook 53 files / 223 tests; page inventory 26 entries (24 conforms, 2 diverges). Chromatic not part of this row (owner skip).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 8 Design lint              | `npm run design:lint`                                                                                                                | PASS, exit 0; 0 errors, 0 warnings.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 10 Backend type-check      | `npm run typecheck --workspace=@mandarin/backend`                                                                                    | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 11 Frontend audit          | `.claude/skills/frontend-audit/SKILL.md`                                                                                             | PASS (2026-12-21, D13). Live = populated, loading, quota_exhausted, offline, error, generated, level-2 scaling (w_00501). N/A by user reachability, covered by API and unit tests (D12): empty (`ExplainService.test.ts`), candidates (`DeterministicRetriever.ts`, `ExplainService.test.ts`). Unit-only (D13): truncated (`ExplainService.test.ts`, `fitExplainToBudget` cases). Frontend tests run 2026-12-21: `npx vitest run src/features/explain src/features/readers` in `apps/frontend`, 38 files, 391 tests, all pass (`logs/epic42-d13-fe-tests.log`). The frontend-audit skill sweep itself was not re-run in this commit. |
| 12 Backend audit           | `.claude/skills/backend-audit/SKILL.md`                                                                                              | PASS for the findings named in the re-close record. Not re-run in this close.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 13 Docs + AC + truth-check | `npm run check:system-map`; `npm run check:doc-links`                                                                                | PASS, both exit 0 (re-run after this close's doc edits).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 14 Design parity           | `npm run check:design-parity`                                                                                                        | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 15 Name discipline         | `npm run check:spine-parity`                                                                                                         | PASS, exit 0 (92 canonical, 2 override, 48 domain, 0 generic, 0 deprecated).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 16 Class catalog           | `npm run check:class-catalog`                                                                                                        | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 17 Rule surface budget     | `npm run check:load`                                                                                                                 | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 18 Solar parity            | `npm run check:solar-parity`                                                                                                         | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 19 Content validation      | `validate:radical-content`; `validate:grammar-content`; `validate:chengyu-content`                                                   | PASS, all exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 20 Custom-property closure | `npm run check:closure`                                                                                                              | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Chromatic                  | (visual regression)                                                                                                                  | SKIPPED by owner decision. The only allowed exception.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

Supporting checks run in this close:

- `SPINE_ROOT=C:/CodeProjects/Personal/spine npm run design-audit:foundation`: PASS, exit 0; page-anatomy findings 0 of 677 total. The full spine audit reports 276 errors repo-wide. Those are pre-existing and outside this gate; recorded from the owner's run, not re-run here.
- `npm run epic:close -- --check`: 6 findings, all on epics 37-41 (owner-ack lines and an epic 40 gate 11 row). None concerns epic 42. Not fixed here: those records belong to other epics.

Tier 1 (rows 1-5, 21) was last run on `44ec240f`. Docs-only edits in this close were checked with `npm run format:check` and `npm run check:commit-message`.

**Epic-status decision (2026-12-21, D13): `completed`.** The close criteria in the binding text (Tier 1 and Tier 2; verification artifact incl. the retrieval contract test) are met: every AC box matches the amended AC, every Tier 2 row is PASS or the owner-skipped Chromatic row, and gate 11 is PASS on the state table. Tier 2 rows 6-20 are the 2026-12-20 results at code HEAD `0ae0da8b`; no code has changed since (the commits after it are docs only), and gate 13 was re-run in the D13 commit. Gate 11 rests on the state table and the frontend test run, not on a fresh frontend-audit sweep. The 2026-12-20 decision (`in-progress`) is superseded. Prior text for the record: **Epic-status decision (final close, 2026-12-20): `in-progress`.** All five AC boxes are ticked (AC4 on the delivered level-scaling and the reader surface). The exit gate is not met: Tier 2 gate 11 is NOT PASS, and the epic rule requires every Tier 2 gate to be PASS. The three unit-only live states (generated, truncated, candidates) cannot be checked live until the quota resets. Next step: a live re-check in the next quota window; if it passes, re-run gate 11 and set `completed`. `completed-with-gaps` is not in the status vocabulary. Epics 43 and 44 stay BLOCKED until the flip.

**Open items for the owner:**

- RAG-1 decision: DECIDED by owner (2026-12-20). Epic 42 keeps the deterministic retriever; the live re-measure is carried to the decision point before Epic 43.
- Gate 11 (2026-12-21, D13): resolved. Truncated is unit-only (owner decision). Candidates is retrieval-only in v1 (D12; a free-text explain entry is new scope, not added). The level-2 live generation passed (`w_00501`).
- Recorded 2026-12-21 (no status change): the generated state was verified live for words `w_00007`, `w_00008` and `w_00009` by a registered test account. Epic status set to `completed` on 2026-12-21 (D13) after gate 11 was recorded as PASS.
- Empty state is not reachable in the UI (no tappable glyph without a word id); covered by unit and Storybook tests only.
- The lesson detail surface is still absent from the tree (D5 lesson half).
- Full spine audit: 276 pre-existing errors repo-wide, outside this gate.
- Epics 37-41 `epic:close` findings need owner-ack lines (not epic 42).

Surface table (re-close record; the final close of 2026-12-20 edited only the epic 42 story and artifact docs, so the rows below stand):

| Surface                                        | Outcome                                                                                                                                                                                                               |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                         | no epic 42 commit touches it since `000fe15c` (git diff); no assistant or retrieval claim to correct; carried from the first close                                                                                    |
| `README.md`, `apps/*/README.md`                | no epic 42 commit touches them since `000fe15c`; carried from the first close                                                                                                                                         |
| `docs/knowledge-base/`, `docs/guides/`         | no change this close; retrieval-seam extraction still carried forward (Deferrals)                                                                                                                                     |
| `docs/coverage.md`, generated `docs/README.md` | `check:system-map` exit 0; no regeneration needed this close                                                                                                                                                          |
| `apps/backend/docs/design.md`                  | carried from the first close (27 directories under `modules/`; `bridge` and `pivot` still undocumented; open)                                                                                                         |
| epic and story docs                            | `story-42-7-explain-fe-slot.md` carries the live browser review (committed this close); `verification-artifact-42-8.md` G1 figures corrected to 30/36 and 17/40 and the AC3 and AC4 rows updated; this README updated |
| `.claude/rules/`                               | no rule changed in this epic; none edited                                                                                                                                                                             |
| `.github/component-registry.json`              | `ExplainSlot` entry present; `importPath` now `features/explain/ExplainSlot.tsx` (fixed in `ceff9d70`)                                                                                                                |

Verification artifact `verification-artifact-42-8.md`: G1 (top-1 30/36 = 83.3%; low-confidence 17/40 = 42.5%) is measured; RAG-1 decided by owner (2026-12-20), live re-measure pending. G2 and G3 closed. G4 partly closed (goldenSetId open). G5 partly closed (reader mounted; lesson surface not in tree). The live browser states remain NOT verified (Gemini 402).

## Design note (UI epics only)

Archetype: detail. The Explain slot is a bounded inline region inside the existing lesson and reading `detail` body, collapsed into the Focus chrome. It is not an always-on card and not a floating or docked panel (A30; `docs/planning/epics/epic-42.md` BR pre-answers).

**Component set (all resolved to a spine export or a repo component; no new spine component):**

- `ExplainSlot` — repo feature component plus a hook. State lives in the hook (`useExplain`), never in `components/`. The registry entry is present (`.github/component-registry.json`, added in story 42-7); its `importPath` is `features/explain/ExplainSlot.tsx` (fixed in `ceff9d70`).
- Disclosure toggle — `Button` from `@coji831/spine-react` with `aria-expanded` and `aria-controls`. No new spine component.
- `Skeleton`, `Spinner` — `@coji831/spine-react`, loading state.
- `Empty` — `@coji831/spine-react`, empty state.
- `Alert` — `@coji831/spine-react`, error and offline states.
- `Badge` — `@coji831/spine-react`, the candidates and truncated markers.
- `Card` — repo component (`apps/frontend/src/shared/components/Card/Card.stories.tsx`), used for candidate cards.
- `GuestUpsell` — repo component (`apps/frontend/src/shared/components/GuestUpsell/GuestUpsell.stories.tsx`), guest quota state.

Spine imports happen at the call site with spine's own names; they are not re-exported through `src/shared/components/index.tsx`.

**State list:** default, hover, focus-visible, active, disabled, loading, empty, error, offline, quota-exhausted, candidates, truncated, report-a-mistake-open.
