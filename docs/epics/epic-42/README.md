---
purpose: "Epic 42 pack — Assistant Explain + Deterministic Retrieval Seam: modules/retrieval (Retriever, PhaseScope, DeterministicRetriever), cache-first Explain chain, report-a-mistake feedback, Explain slot in lesson and reading detail"
status: in-progress
last-verified: 2026-12-20
type: planning
---

# Epic 42: Assistant Explain + Deterministic Retrieval Seam

**Status:** in-progress — nine stories completed on `epic-42-assistant-explain`. AC1, AC2, AC3, AC4 (reader surface, owner decision A) and AC5 are ticked. Epic close is not reached: gate 11 is not PASS (the live browser pass is blocked by an external billing blocker, see Verification), so the epic stays `in-progress` (see the epic-status decision in the close record). Readiness at plan time: `npm run epic:ready -- 42` READY (dependencies 27, 34, 35 all completed). The binding text is [`docs/planning/epics/epic-42.md`](../../planning/epics/epic-42.md), which wins on conflict. Tier 1 (`quality-gates` rows 1-5, 21) on every change; Tier 2 at close. Blocks 43 and 44; 48 is the release gate.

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
- [x] AC4 (FE): the Explain slot renders in the reader (lesson/reading `detail` body; the reader is the live surface in this tree — no lesson detail surface exists), level-scaled, collapsed into the Focus chrome. Verified by the 42-7 story tests, the live review in `story-42-7-explain-fe-slot.md` and `verification-artifact-42-8.md` G5, and the Storybook component surface. _(2026-12-20, owner decision A: reader accepted as the AC4 surface; see D11.)_
- [x] AC5 (guest): cache and DB reads come first; on a cache miss, guest generation runs under the L5 demo quota through `IAIQuota` (not reads-only). Verified by the guest path test in 42-5 and the quota-exhausted state in 42-9.

**AC close evidence (re-close 2026-12-20):**

- AC3 `[x]`: quota is charged on success only. `ExplainService.generate` calls `IAIQuota.state` for headroom, then `gateway.generate`, then `IAIQuota.consume` (`apps/backend/src/modules/assistant/services/ExplainService.ts`, lines 154-194). Tests in `apps/backend/src/modules/assistant/__tests__/ExplainService.test.ts`: "generates on a miss: checks headroom, calls the vendor, consumes on success and persists the row" (line 314); "consumes nothing and writes no row when the gateway fails" (line 431); "consumes nothing and writes no row when the model body is empty" (line 442). Budget: `EXPLAIN_MAX_OUTPUT_TOKENS = 512` and `fitExplainToBudget` tests (lines 603-640), including the at-budget terminator case (line 625). Feedback stores a row (42-6; `AssistantFeedbackService.test.ts`).
- AC4 `[x]`: the slot is mounted in the reader (`apps/frontend/src/pages/learn/readers/ReadersPage.tsx`, the `explainSlot` prop, collapsed by default). The live browser pass covered the collapsed and expanded states only (see Verification).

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
- No unit tests for `AssistantFeedbackService` and the three assistant repositories: CLOSED in `48c2b2f7` (`services/__tests__/AssistantFeedbackService.test.ts`; `repositories/__tests__/AssistantFeedbackRepository.test.ts`, `ExplainCacheRepository.test.ts`, `ExplainSubjectRepository.test.ts`). The `ExplainSlot` container has no unit test file of its own; the mount is covered by `apps/frontend/src/pages/learn/readers/__tests__/ReadersPage.explainSlot.test.tsx`. OPEN (MEDIUM, owner to accept the coverage or name a test story).
- Dead `ExplainResponse.quota` field: CLOSED (absent from `packages/shared-types/src/index.ts:858`).
- `ExplainSlot` component-registry `importPath`: CLOSED in `ceff9d70` (`.github/component-registry.json` now reads `features/explain/ExplainSlot.tsx`).
- `ExplainPromptOutput` imported past the prompts barrel: CLOSED (`ExplainService.ts` imports from `../../../prompts/index.js`).
- `POST /v1/assistant/feedback` has no rate limit: CLOSED in `48c2b2f7` (`ASSISTANT_FEEDBACK_LIMITER_CONFIG`, 10 requests per minute per IP, mounted at `apps/backend/src/nest/configure-app.ts:101`; test `rate-limit-assistant-feedback.test.ts`).
- Quota consumed before the vendor call and not released on failure (G2, D8 mismatch): CLOSED in `48c2b2f7` (consume after a successful generation; tests above).
- Frontend 429 from a quota refusal is not mapped on the toggle path: CLOSED. A quota refusal is `status: "quota_exhausted"` with HTTP 200; `classifyExplainError` maps 429 to `error` (`useExplain.test.tsx` lines 102 and 218).
- `ExplainSlot` has no live mount in any surface: CLOSED for the reader in `ceff9d70` (`ReadersPage.tsx`). The lesson surface is not in the tree (Deferrals).
- Top-1 retrieval accuracy: MEASURED on the seed set in `4e05d63e` at 30 of 36 (83.3%), below the 85% RAG-1 threshold; low-confidence 17 of 40 (42.5%), above the 30% threshold. The RAG-1 gate trips on this seed set. OPEN: the seed set is not the labelled Epic 34 set, so the RAG-1 decision waits for the owner and the labelled set.
- `goldenSetId` is null on Explain rows: OPEN (G4 part; the Epic 34 fixture rows carry `rag-1-v1` but no content id or query text).
- Live browser states not verified (populated, loading, empty, offline, quota, candidates): OPEN. External blocker: the Gemini account returns HTTP 402 (billing on the `gemini-service` project), so the populated path cannot run live. The Storybook stories and unit tests cover these states, not a live pass.
- Chromatic visual regression: SKIPPED by owner decision (the only gate allowed to stay skipped).

## Verification (at close)

Re-close run 2026-12-20 on branch `epic-42-assistant-explain`, code HEAD `4e05d63e` (first close `000fe15c`; plan pack `3203a95e`). Tier 2 rows 6-20 re-run except Chromatic. Raw log for the full suite: `logs/epic42-reclose-test-full.log`. Tier 1 rows (1-5, 21) were not re-run in this close and run before ship-pr. A row is not claimed unless it ran.

Gate table (Tier 2, re-close):

| Gate                       | Command                                                                                                                              | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6 Full tests               | `npm run test:full`                                                                                                                  | PASS, exit 0. Log: 251 files / 2598 tests and 255 files / 2005 tests pass (`logs/epic42-reclose-test-full.log`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 7 Story tests + ledgers    | `npm run test-storybook --workspace=@mandarin/frontend`; `check:registry-stories`; `check:module-boundaries`; `check:page-inventory` | PASS, all exit 0 (storybook axe gate included). Chromatic not part of this row (owner skip).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 8 Design lint              | `npm run design:lint`                                                                                                                | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 10 Backend type-check      | `npm run typecheck --workspace=@mandarin/backend`                                                                                    | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 11 Frontend audit          | `.claude/skills/frontend-audit/SKILL.md`                                                                                             | NOT PASS (partial; external blocker). Part 1 (`references/part1-uiux-and-ai-slop.md`) reviewed against the code and the reader slot: the view renders loading (`aria-busy`), empty, error, offline, quota, candidates, truncated and report states; the disclosure uses `aria-expanded` and `aria-controls`; the slot imports `features/auth` (barrel). The live pass covered collapsed and expanded only; populated, loading, empty, offline, quota and candidates are NOT verified live. Blocker: Gemini HTTP 402 (billing, `gemini-service`). Not re-run this close: `design-audit:foundation` (needs `SPINE_ROOT`); last close 0 page-anatomy findings. |
| 12 Backend audit           | `.claude/skills/backend-audit/SKILL.md`                                                                                              | PASS for the findings it named. Both MEDIUM findings CLOSED: feedback rate limit present (`ASSISTANT_FEEDBACK_LIMITER_CONFIG`, `configure-app.ts:101`); unit tests present for `AssistantFeedbackService` and the three assistant repositories. Both LOW findings CLOSED (`quota` field removed; `ExplainPromptOutput` via the prompts barrel). Full re-audit not re-run.                                                                                                                                                                                                                                                                                   |
| 13 Docs + AC + truth-check | `npm run check:system-map`; `npm run check:doc-links`                                                                                | PASS, both exit 0 (see the re-run note below the table).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 14 Design parity           | `npm run check:design-parity`                                                                                                        | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 15 Name discipline         | `npm run check:spine-parity`                                                                                                         | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 16 Class catalog           | `npm run check:class-catalog`                                                                                                        | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 17 Rule surface budget     | `npm run check:load`                                                                                                                 | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 18 Solar parity            | `npm run check:solar-parity`                                                                                                         | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 19 Content validation      | `validate:radical-content`; `validate:grammar-content`; `validate:chengyu-content`                                                   | PASS, all exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 20 Custom-property closure | `npm run check:closure`                                                                                                              | PASS, exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Chromatic                  | (visual regression)                                                                                                                  | SKIPPED by owner decision. Allowed exception: the only gate left open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

Re-run note: `check:system-map` and `check:doc-links` were run again after this README and the verification artifact were edited, and both exit 0 (see the commit).

Epic close check: `npm run epic:close -- --check` reports 6 findings, all on epics 37-41 (owner-ack lines missing from the commits that set `epic-status: completed` on 37, 38, 39, 40 and 41; epic 40 gate 11 row not PASS). None concerns epic 42. Epic 42 is `in-progress`, so the closed-epic rules do not apply to it. Not fixed here: those findings are in other epics' records and need the owner's acknowledgement.

**Epic-status decision (this close):** `epic-status` stays `in-progress`. Reasons: (1) `completed-with-gaps` is not in the epic status vocabulary (`docs/templates` and `.claude/rules/documentation-standards.md`: `planned`, `in-progress`, `completed`, `parked`, `retired`, `deferred`); (2) `scripts/epic-ready.mjs` treats only `completed` as closed, so setting it would leave dependents 43 and 44 BLOCKED; (3) the close rules require Tier 2 green, and gate 11 is not PASS, which is not a named owner exception. The recommendation the run took: keep `in-progress` until the gate 11 blocker clears and the owner decides on the RAG-1 and `goldenSetId` findings.

Surface table (each surface checked this close):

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

Verification artifact `verification-artifact-42-8.md`: G1 (top-1 30/36 = 83.3%; low-confidence 17/40 = 42.5%) is measured and open for the RAG-1 decision. G2 and G3 closed. G4 partly closed (goldenSetId open). G5 partly closed (reader mounted; lesson surface not in tree). The live browser states remain NOT verified (Gemini 402).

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
