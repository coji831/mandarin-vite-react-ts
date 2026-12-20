---
purpose: "Epic 42 pack — Assistant Explain + Deterministic Retrieval Seam: modules/retrieval (Retriever, PhaseScope, DeterministicRetriever), cache-first Explain chain, report-a-mistake feedback, Explain slot in lesson and reading detail"
status: planned
last-verified: 2026-12-20
type: planning
---

# Epic 42: Assistant Explain + Deterministic Retrieval Seam

**Status:** planned — nine stories, none started. Readiness at plan time: `npm run epic:ready -- 42` READY (dependencies 27, 34, 35 all completed). The binding text is [`docs/planning/epics/epic-42.md`](../../planning/epics/epic-42.md), which wins on conflict. Tier 1 (`quality-gates` rows 1-5, 21) on every change; Tier 2 at close. Blocks 43 and 44; 48 is the release gate.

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

**Premise re-measured 2026-12-20.** These replace the epic file's "not yet in tree" notes; the epic body is unchanged.

- Epic 34 is completed (`docs/planning/epics/epic-34.md` front-matter `epic-status: completed`).
- `IAIQuota` exists in `packages/shared-types/src/index.ts:640-645`, implemented by `QuotaService` (`apps/backend/src/modules/ai/services/quota.service.ts:122`).
- `AICallLog` exists in `apps/backend/prisma/schema.prisma:1174-1209`.
- `getStudiedSet` and `isMastered` exist in `packages/shared-constants/src/mastery.js` (lines 27 and 57). They are imported, never redeclared.
- Not in tree, as expected: `modules/retrieval`, `ExplainCache`, `AssistantFeedback`, any `/v1/assistant/*` entry in `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`), and `ExplainSlot` in `.github/component-registry.json`.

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
- `ExplainResponse` — `{ status: "ok" | "candidates" | "empty"; source?: "curated" | "cache" | "db" | "generated"; body?: string; truncated?: boolean; candidates?: RetrievalHit[]; explainId?: string; quota?: AIQuotaState }` — `packages/shared-types`. Consumed by the FE slot.
- `FeedbackRequest` — `{ explainId: string; note?: string }` — `packages/shared-types`. Body of `POST /v1/assistant/feedback` (authenticated, D4). Consumed by the FE slot.
- `POST /v1/assistant/explain` — new route; `ROUTE_PATTERNS` entry added in story 42-5 (the `ROUTE_PATTERNS` object does not yet contain it). Consumed by the FE slot.
- `POST /v1/assistant/feedback` — new route; `ROUTE_PATTERNS` entry added in story 42-6. Consumed by the FE slot.
- `ExplainCache` — Prisma model (new, 42-4). Keyed by `contentId`, `kind`, `level`; stores the generated `body`, `truncated`, and timestamps. Written only by the explain service (42-5). Consumed by 42-5.
- `AssistantFeedback` — Prisma model (new, 42-4). Fields: `explainId`, `userId`, `note`, `createdAt`. Written by 42-6.

## Stories

| #    | Story                                                                | Status  | Commit |
| ---- | -------------------------------------------------------------------- | ------- | ------ |
| 42-1 | Retrieval module skeleton and conformance test                       | planned | —      |
| 42-2 | Exact tiers (content_id, glyph, pinyin, NFKC) and PhaseScope ranking | planned | —      |
| 42-3 | Fuzzy and BM25 tiers and candidate fallback                          | planned | —      |
| 42-4 | Prisma migration: ExplainCache and AssistantFeedback                 | planned | —      |
| 42-5 | Explain service: curated, cache, db, generate via IAIGateway         | planned | —      |
| 42-6 | POST /v1/assistant/feedback, ROUTE_PATTERNS, validation              | planned | —      |
| 42-7 | Explain FE slot (lesson and reading detail)                          | planned | —      |
| 42-8 | Golden-set and outcome linkage tests + verification artifact         | planned | —      |
| 42-9 | Edge-state sweep                                                     | planned | —      |

Build order: 42-1 then (42-2 || 42-4) then 42-3, then 42-5, then (42-6 || 42-7), then 42-8, then 42-9.

## Acceptance criteria

- [ ] AC1 (BE): `modules/retrieval` exports `Retriever` and `PhaseScope`, and `DeterministicRetriever` passes the conformance test that it satisfies `Retriever`. Verified by the contract test in 42-1 and 42-8. The Explain service consumes it through the interface.
- [ ] AC2 (BE): Explain returns curated or cached content first and makes no Gemini or vendor call for known items; generation runs only on a cache miss. Phase scope ranks and limits content and never locks it. Verified by the Explain service test in 42-5 (no vendor call on curated or cache hit) and the ranking test in 42-2.
- [ ] AC3 (BE): The 512-token per-turn budget is enforced (`maxOutputTokens` plus truncation with the `truncated` flag). Generation counts through `IAIQuota` and is recorded in `AICallLog`; cache and curated hits do not call `IAIQuota`. `POST /v1/assistant/feedback` accepts and stores a row. Verified in 42-5 and 42-6.
- [ ] AC4 (FE): the Explain slot renders in lesson and reading `detail` bodies, level-scaled, collapsed into the Focus chrome. Verified by the 42-7 story tests and the Storybook component surface.
- [ ] AC5 (guest): cache and DB reads come first; on a cache miss, guest generation runs under the L5 demo quota through `IAIQuota` (not reads-only). Verified by the guest path test in 42-5 and the quota-exhausted state in 42-9.

## Deferrals

- Conversation SSE -> epic 43 (consumer of this seam).
- Suggestions -> epic 39 (the old 32 suggestion surface).
- Guardian content and daily plan -> epic 44.
- RAG vector retrieval and embeddings -> satellite, not named in the epic file (the pgvector column is reserved; embeddings wait for the RAG-1 gate: golden-set top-1 below 85% or at least 30% low-confidence turns).
- Autonomous agent -> satellite, not named in the epic file.
- Decline-and-redirect on phase scope -> not v1 (D2; AC2 bans it).
- Review and quiz Focus-surface Explain -> not v1 (D5).

## Verification (at close)

| Gate   | Command              | Result                          |
| ------ | -------------------- | ------------------------------- |
| Tier 2 | `quality-gates` 6-20 | <pass, or the key failure line> |

## Design note (UI epics only)

Archetype: detail. The Explain slot is a bounded inline region inside the existing lesson and reading `detail` body, collapsed into the Focus chrome. It is not an always-on card and not a floating or docked panel (A30; `docs/planning/epics/epic-42.md` BR pre-answers).

**Component set (all resolved to a spine export or a repo component; no new spine component):**

- `ExplainSlot` — repo feature component plus a hook. State lives in the hook (`useExplain`), never in `components/`. Must be added to `.github/component-registry.json` before the engineer builds it (precondition recorded in story 42-7). The registry currently has no `ExplainSlot` entry.
- Disclosure toggle — `Button` from `@coji831/spine-react` with `aria-expanded` and `aria-controls`. No new spine component.
- `Skeleton`, `Spinner` — `@coji831/spine-react`, loading state.
- `Empty` — `@coji831/spine-react`, empty state.
- `Alert` — `@coji831/spine-react`, error and offline states.
- `Badge` — `@coji831/spine-react`, the candidates and truncated markers.
- `Card` — repo component (`apps/frontend/src/shared/components/Card/Card.stories.tsx`), used for candidate cards.
- `GuestUpsell` — repo component (`apps/frontend/src/shared/components/GuestUpsell/GuestUpsell.stories.tsx`), guest quota state.

Spine imports happen at the call site with spine's own names; they are not re-exported through `src/shared/components/index.tsx`.

**State list:** default, hover, focus-visible, active, disabled, loading, empty, error, offline, quota-exhausted, candidates, truncated, report-a-mistake-open.
