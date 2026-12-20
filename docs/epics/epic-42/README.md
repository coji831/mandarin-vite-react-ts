---
purpose: "Epic 42 pack — Assistant Explain + Deterministic Retrieval Seam: modules/retrieval (Retriever, PhaseScope, DeterministicRetriever), cache-first Explain chain, report-a-mistake feedback, Explain slot in lesson and reading detail"
status: in-progress
last-verified: 2026-12-20
type: planning
---

# Epic 42: Assistant Explain + Deterministic Retrieval Seam

**Status:** in-progress — nine stories completed on `epic-42-assistant-explain` (HEAD `7d4f6034`); AC1, AC2 and AC5 met; AC3 and AC4 open (see Acceptance criteria). Epic close is blocked on the gate 11 Part 1 review and the AC4 mount, so the epic is not `completed` and not `completed-with-gaps` yet (owner decision, see the close record). Readiness at plan time: `npm run epic:ready -- 42` READY (dependencies 27, 34, 35 all completed). The binding text is [`docs/planning/epics/epic-42.md`](../../planning/epics/epic-42.md), which wins on conflict. Tier 1 (`quality-gates` rows 1-5, 21) on every change; Tier 2 at close. Blocks 43 and 44; 48 is the release gate.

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

Plan pack commit: `3203a95e`. Code review: APPROVED, no blocking defects.

Build order: 42-1 then (42-2 || 42-4) then 42-3, then 42-5, then (42-6 || 42-7), then 42-8, then 42-9.

## Acceptance criteria

- [x] AC1 (BE): `modules/retrieval` exports `Retriever` and `PhaseScope`, and `DeterministicRetriever` passes the conformance test that it satisfies `Retriever`. Verified by the contract test in 42-1 and 42-8. The Explain service consumes it through the interface.
- [x] AC2 (BE): Explain returns curated or cached content first and makes no Gemini or vendor call for known items; generation runs only on a cache miss. Phase scope ranks and limits content and never locks it. Verified by the Explain service test in 42-5 (no vendor call on curated or cache hit) and the ranking test in 42-2.
- [ ] AC3 (BE): The 512-token per-turn budget is enforced (`maxOutputTokens` plus truncation with the `truncated` flag). Generation counts through `IAIQuota` and is recorded in `AICallLog`; cache and curated hits do not call `IAIQuota`. `POST /v1/assistant/feedback` accepts and stores a row. Verified in 42-5 and 42-6.
- [ ] AC4 (FE): the Explain slot renders in lesson and reading `detail` bodies, level-scaled, collapsed into the Focus chrome. Verified by the 42-7 story tests and the Storybook component surface.
- [x] AC5 (guest): cache and DB reads come first; on a cache miss, guest generation runs under the L5 demo quota through `IAIQuota` (not reads-only). Verified by the guest path test in 42-5 and the quota-exhausted state in 42-9.

**AC close reasons (unticked ACs keep their box; the binding AC text is unchanged):**

- AC3 `[ ]`: budget (512 via `EXPLAIN_MAX_OUTPUT_TOKENS`, `fitExplainToBudget`), `IAIQuota.consume` before the vendor call, `AICallLog` row, and feedback storage are in place. Not met as written: D8 says quota is recorded "only on success", but `ExplainService` consumes before the vendor call and `IAIQuota` has no release path, so a failed generation spends quota (gap G2 in `verification-artifact-42-8.md`). The `truncated` flag is also set on a body that already ends on a sentence terminator at the budget (reviewer finding, below).
- AC4 `[ ]`: partly met. `ExplainSlot` and its view and hook exist and are story-tested, but nothing in `apps/frontend/src` mounts `ExplainSlot` (verified by grep at close). The lesson surface and the reading passage mapping are not wired (42-9 carried gaps). Stays open until a mount story lands. Not `completed` while AC4 is open.

## Deferrals

- Conversation SSE -> epic 43 (consumer of this seam).
- Suggestions -> epic 39 (the old 32 suggestion surface).
- Guardian content and daily plan -> epic 44.
- RAG vector retrieval and embeddings -> satellite, not named in the epic file (the pgvector column is reserved; embeddings wait for the RAG-1 gate: golden-set top-1 below 85% or at least 30% low-confidence turns).
- Autonomous agent -> satellite, not named in the epic file.
- Decline-and-redirect on phase scope -> not v1 (D2; AC2 bans it).
- Review and quiz Focus-surface Explain -> not v1 (D5).

**Known findings carried forward (code review APPROVED, no blocking defects; owner of each is recorded, none is silently closed):**

- Cross-feature import: `features/explain/ExplainSlot.tsx` imports `../auth/context/AuthContext`, not the `features/auth` barrel. Owner: the AC4 mount story (no receiving epic named yet; owner to name one).
- `truncated` flag set when the body already ends on a sentence terminator at the budget. Owner: AC3 follow-up (no receiving epic named yet; owner to name one).
- No unit tests for `AssistantFeedbackService`, the three assistant repositories (`AssistantFeedbackRepository`, `ExplainCacheRepository`, `ExplainSubjectRepository`) and the `ExplainSlot` container. Owner: AC4 mount story for the container; backend tests owner to be named. MEDIUM under gate 12.
- Dead `ExplainResponse.quota` field in `packages/shared-types`. Owner: not v1 (cleanup in the AC3 follow-up).
- `ExplainSlot` component-registry `importPath` is `features/explain/components` while the container is in `features/explain`. Owner: AC4 mount story.
- `ExplainPromptOutput` imported bypassing the prompts barrel. Owner: repo-wide cleanup item, not v1.
- `POST /v1/assistant/feedback` has no rate limit. Owner: release gate 48 (owner to confirm). MEDIUM under gate 12.
- Quota is consumed before the vendor call and not released on failure (G2, D8 mismatch). Owner: AC3 follow-up; the architect was asked in story 42-8.
- Frontend 429 from a quota refusal is not mapped on the toggle path (42-9 carried gap). Owner: AC4 mount story.
- Top-1 retrieval accuracy not measured (verification artifact G1). Owner: Epic 34 labelled retrieval set; RAG-1 gate cannot be decided until then.
- `ExplainSlot` has no live mount in any surface: `apps/frontend/src` has no importer outside `features/explain` (checked by grep at close). Stated here so the verification artifact and this record agree.

## Verification (at close)

Close run 2026-12-20 on branch `epic-42-assistant-explain`, HEAD `7d4f6034` (plan pack `3203a95e`). Raw logs: `logs/epic42-close-*.log`. Rows follow `quality-gates`; no row is claimed that was not run.

Gate table (Tier 2 rows 6-20 as the close ran them):

| Gate                           | Command                                                                                                                                     | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1, 2, 4 (Tier 1, close re-run) | `npm run build --workspace=@mandarin/frontend`; `npm run lint --workspace=@mandarin/backend`; `npm run lint --workspace=@mandarin/frontend` | build exit 0 (type-check of the frontend graph); backend lint exit 0; frontend lint 0 errors, 30 warnings (pre-existing, outside epic files)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 6                              | `npm run test:full`                                                                                                                         | exit 0. Backend 243 files / 2540 tests pass; frontend 254 files / 1999 tests pass                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 7                              | `npm run test-storybook --workspace=@mandarin/frontend`; `check:registry-stories`; `check:module-boundaries`; `check:page-inventory`        | all exit 0 (storybook 53 files / 223 tests pass, including the axe gate)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 8                              | `npm run design:lint`                                                                                                                       | exit 0 (design.md lint 0 errors, 0 warnings)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 10                             | `npm run typecheck --workspace=@mandarin/backend`                                                                                           | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 11                             | `.claude/skills/frontend-audit/SKILL.md`                                                                                                    | NOT GREEN. Machine gates pass: `design-audit:foundation` exit 0 (0 page-anatomy findings); `build` and `lint` above; storybook above. Not run: the Part 1 visual and elevation review on the rendered slot (the slot is not mounted, so there is no live route to review) and Chromatic (token not available locally). Finding: `ExplainSlot.tsx` imports `../auth/context/AuthContext` directly, not the `features/auth` barrel (MEDIUM). Owner decision needed (see Deferrals).                                                                                                                                                                                                                                                                                                                                                                                          |
| 12                             | `.claude/skills/backend-audit/SKILL.md`                                                                                                     | 0 HIGH, 2 MEDIUM, 2 LOW, against `modules/assistant` and `modules/retrieval`. MEDIUM: `POST /v1/assistant/feedback` has no rate limit; no unit tests for `AssistantFeedbackService` and the three assistant repositories. LOW: dead `ExplainResponse.quota`; `ExplainPromptOutput` imported past the prompts barrel. Checked clean: error messages use "Failed to {action} {resource}" (plus the `AUTH_REQUIRED` message); controller depends on services only; DTO validation at the controller boundary; constructor injection; the migration `20261220140000_add_explain_cache_and_assistant_feedback` is additive (no DROP); `explain` is `optionalAuth` with a guest test, `feedback` is `requireAuth` (intentional, D4); `ROUTE_PATTERNS` carries `/v1/assistant/explain` and `/v1/assistant/feedback` verbatim. Owner acceptance of the two MEDIUM findings needed. |
| 13                             | `npm run check:system-map`; `npm run check:doc-links`                                                                                       | first run exit 1 on both. `check:system-map`: generated blocks in `docs/README.md` and `docs/coverage.md` were stale; fixed by `npm run generate:system-map`; now exit 0. `check:doc-links`: spine canary stated 156 files / 52 registry entries, derived 157 / 53 (epic 42 added `ExplainSlot.tsx` and its registry row); fixed in `docs/guides/design/spine-usage.md`; now exit 0 (127 current = 127 pinned baseline, 0 new, 0 stale).                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 14                             | `npm run check:design-parity`                                                                                                               | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 15                             | `npm run check:spine-parity`                                                                                                                | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 16                             | `npm run check:class-catalog`                                                                                                               | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 17                             | `npm run check:load`                                                                                                                        | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 18                             | `npm run check:solar-parity`                                                                                                                | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 19                             | `npm run validate:radical-content`; `validate:grammar-content`; `validate:chengyu-content`                                                  | all exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 20                             | `npm run check:closure`                                                                                                                     | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Epic close check: `npm run epic:close -- --check` reports 6 findings, all on epics 37-41 (owner-ack lines missing from commits that set `epic-status: completed`; epic 40 gate 11 row not PASS). None concerns epic 42. Not fixed here: the owner-ack lines are history and need the owner's acknowledgement, and the epic 40 gate 11 row needs a real audit run.

Surface table (each surface opened and checked this close):

| Surface                                        | Outcome                                                                                                                                                                                                                                                                                              |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                         | verified current for epic 42 scope (no assistant or retrieval claim to correct; no change)                                                                                                                                                                                                           |
| `README.md`, `apps/*/README.md`                | no epic 42 count or route claim found; no change                                                                                                                                                                                                                                                     |
| `docs/knowledge-base/`, `docs/guides/`         | `docs/guides/design/spine-usage.md` canary corrected (157 / 53). Knowledge-base extraction of the retrieval seam is NOT done in this close; carried forward (see Deferrals)                                                                                                                          |
| `docs/coverage.md`, generated `docs/README.md` | regenerated by `npm run generate:system-map`; check exit 0                                                                                                                                                                                                                                           |
| `apps/backend/docs/design.md`                  | module count corrected: 27 directories under `modules/` (was 23); root app module wires 25 feature modules (`SharedModule` and `GuardsModule` excluded; `pivot` and `retrieval` are not root-imported). Generator still lists `bridge` and `pivot` as undocumented in that file (pre-existing; open) |
| epic and story docs                            | story 42-9 status line corrected to completed; story table in this README updated                                                                                                                                                                                                                    |
| `.claude/rules/`                               | no rule changed in this epic; none edited                                                                                                                                                                                                                                                            |
| `.github/component-registry.json`              | `ExplainSlot` entry present (added in 42-7); the design note below is corrected to say so                                                                                                                                                                                                            |

Verification artifact `verification-artifact-42-8.md`: retrieval conformance and golden-set linkage numbers stand as recorded. The gaps it lists (G1-G5) are carried forward in Deferrals below.

## Design note (UI epics only)

Archetype: detail. The Explain slot is a bounded inline region inside the existing lesson and reading `detail` body, collapsed into the Focus chrome. It is not an always-on card and not a floating or docked panel (A30; `docs/planning/epics/epic-42.md` BR pre-answers).

**Component set (all resolved to a spine export or a repo component; no new spine component):**

- `ExplainSlot` — repo feature component plus a hook. State lives in the hook (`useExplain`), never in `components/`. The registry entry the design required is present (`.github/component-registry.json`, added in story 42-7); its `importPath` is `features/explain/components` while the container sits in `features/explain` (known finding, below).
- Disclosure toggle — `Button` from `@coji831/spine-react` with `aria-expanded` and `aria-controls`. No new spine component.
- `Skeleton`, `Spinner` — `@coji831/spine-react`, loading state.
- `Empty` — `@coji831/spine-react`, empty state.
- `Alert` — `@coji831/spine-react`, error and offline states.
- `Badge` — `@coji831/spine-react`, the candidates and truncated markers.
- `Card` — repo component (`apps/frontend/src/shared/components/Card/Card.stories.tsx`), used for candidate cards.
- `GuestUpsell` — repo component (`apps/frontend/src/shared/components/GuestUpsell/GuestUpsell.stories.tsx`), guest quota state.

Spine imports happen at the call site with spine's own names; they are not re-exported through `src/shared/components/index.tsx`.

**State list:** default, hover, focus-visible, active, disabled, loading, empty, error, offline, quota-exhausted, candidates, truncated, report-a-mistake-open.
