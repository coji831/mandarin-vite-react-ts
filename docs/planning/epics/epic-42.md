---
purpose: "Assistant Explain + Deterministic Retrieval Seam"
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: in-progress
dependencies: [27, 34, 35]
---

# Epic 42 — Assistant Explain + Deterministic Retrieval Seam _(E.1)_ _(Tier 1)_

**Goal:** Ship Assistant Slot 1 (Explain) on a first-class deterministic retrieval module — cache-first, phase-scoped, no embeddings.

**Boundary — IN:** first-class `modules/retrieval` (**C14**) — `Retriever` interface + `DeterministicRetriever` (content_id → glyph → pinyin → fuzzy/NFKC → BM25) + `PhaseScope` filter + low-confidence candidate fallback; E.1 Explain slot (curated→cache→shared-DB→generate chain; per-turn token budget ~512; the per-user daily quota enforced through Epic 34's `IAIQuota` contract — one shared `AICallLog`-backed counter, **Explain generation counts in the 5/day AI-generation bucket**; `POST /v1/assistant/feedback` "report a mistake"); Explain UI surface; golden-set authoring rides 34 (S15) _(premise correction 2026-12-15: was "29", old numbering; `AICallLog`/golden-set authoring live in Epic 34's M2)_. **Guest (S-09, recorded 2026-12-16):** cache/DB-first reads (no vendor cost); on a cache miss, generation runs **under the L5 demo quota through Epic 34's `IAIQuota` contract** (L1/P11-AMEND — guest generation under quota, not reads-only; no Epic 42-local cap). The studied set is Epic 35's `getStudiedSet` (`packages/shared-constants`) — imported, never redeclared (moved from Epic 39, recorded 2026-12-16).

**Boundary — NON-GOALS (OUT):** conversation SSE → 43; RAG vector/embeddings → satellite (PinyinPal reserves the pgvector column only); suggestions → 39; Guardian content/daily-plan → 44; autonomous agent → satellite. _(Premise correction 2026-12-15: the three destination epics were old-numbering residue — conversation SSE was "31" → Epic 43, suggestions was "32" → Epic 39 (absorbs old 32), Guardian content/daily-plan was "33" → Epic 44; see [Old to new](../epics-25-49.md#old-to-new).)_

**Rough AC (5):**

1. BE: `modules/retrieval` exposes the `Retriever` interface with `DeterministicRetriever` + `PhaseScope` filter; E.1 consumes it (contract test; a future hybrid = new impl, not a rewrite). _(Seam ownership, recorded 2026-12-16, clauses 3–5: `Retriever` + `PhaseScope` are Epic 42's contract, landed as the epic's first story and exported from `modules/retrieval`; the conformance test (`DeterministicRetriever` satisfies `Retriever`) lives here; Epics 43 and 44 are consumers, redeclare nothing and inject an in-memory fake in their tests.)_
2. BE: Explain returns cached/curated content first (no Gemini call) for known items; generation only on cache miss; phase-scoped through a **phase-priority signal** that ranks/limits content by phase metadata — **never a lock** (L2/L6; no decline + redirect) (S-09, recorded 2026-12-16).
3. BE: per-turn token budget (~512) enforced; the per-user daily quota is enforced through Epic 34's `IAIQuota` contract (the single `AICallLog`-backed counter; Explain counts in the 5/day AI-generation bucket) — no Epic 42-local cap; feedback endpoint accepts and stores.
4. FE: Explain slot renders in reader (lesson/reading detail body; the reader is the live surface in this tree — no lesson detail surface exists) (embedded, level-scaled) — story coverage. _(2026-12-20, owner decision A: reader accepted as the AC4 surface.)_
5. Guest contract: cache/DB-first reads come first (no vendor cost); on a cache miss, generation runs under the L5 demo quota through Epic 34's `IAIQuota` contract (L1/P11-AMEND — not reads-only) (S-09, recorded 2026-12-16).

**UI scope:** `UI: Explain assistant slot (embedded, level-scaled, cache-first) + report-a-mistake affordance — design spec TBD`.

**Dependencies:** needs 34 (E.0), 35 (practice engine and the studied set — `getStudiedSet`/`isMastered`) and 27 (content metadata for `PhaseScope`). **Blocks:** 43, 44; 48 is the release gate. _(Dependency line updated 2026-12-16: 39 removed — the studied set moved from Epic 39 to Epic 35 (`getStudiedSet`, recorded 2026-12-16) and Epic 42 consumes no 39 artefact (suggestions are a non-goal), so the edge was stale (clause 2). Blocks line added 2026-12-16; premise correction 2026-12-15: "32 (studied-set coaching)" was old-numbering residue; new 32 is the ActivityEvent substrate, and old 32's suggestion surface is Epic 39; see [Old to new](../epics-25-49.md#old-to-new).)_

**Close criteria:** BR/impl + Storybook-first Explain UI; Tier 1 + Tier 2 (story tests, design audit, backend type-check); verification artifact incl. the retrieval contract test.

## Amendments in force (BR)

- **A30 — Explain slot must be mode-aware** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  keep the deterministic retrieval module (reused by 43/44); the Explain slot is an in-card Focus
  surface — it collapses into the Focus chrome rather than rendering as an always-on card, and
  definitions are L2-only. Applied at BR time; the amendment wins where it conflicts with the body.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

Research refs are the hub-archive pack, `_archive/pinyinpal-vision/research/`; the audit record is
`_archive/pinyinpal-vision/audit-2026/`.

- **What does "definitions are L2-only" mean?** → Explain/definition text is in the target language
  (L2) only — no first-language translation; the PO verdict adds the rule and bars the slot from
  review/quiz Focus surfaces (`audit-2026/epic-cards/po-verdicts.md:161-162`); A30 carries it
  (`docs/planning/epics-25-49.md:166-169`).
- **Where does the slot render?** → A bounded inline region inside the existing `detail` body,
  collapsed into the Focus chrome — not an always-on card and not a floating/docked panel, which would
  be a third chrome mode (`docs/guides/design/design-reasoning.md:21,60`; designer verdict
  `designer-verdicts.md:110-116`; A30). Host surfaces — see Owner-only.
- **Does Explain count toward the guest AI quota?** → Yes: generation counts in the 5/day
  AI-generation bucket through Epic 34's `IAIQuota` (one shared `AICallLog`-backed counter; no
  42-local cap) (`docs/planning/epics/epic-34.md:23,28`); cache/DB hits cost no vendor call.
- **May a guest generate?** → Yes, under the L5 demo quota — L1 grants all features and P11-AMEND
  amends S11 to bounded guest cost (`docs/business/business-model.md:144,148,158`); the epic's S-09
  rule matches.
- **Is phase scoping a lock?** → No: L2/L6 make phase a priority signal only, never a wall
  (`business-model.md:145,149`). The tree's phase metadata today is `GrammarPattern.phase`
  (`apps/backend/prisma/schema.prisma:941`), per-learner `PhaseGate.currentPhase` (`:292`) and
  `PHASE_CONFIGS` (`apps/frontend/src/features/quiz/engine/PhaseStrategyRegistry.ts:41`); Epic 27 added
  no word-level phase column, so the BR pins the fields `PhaseScope` reads (recommend HSK level +
  grammar phase, ranking only).
- **What is the studied set?** → Epic 35's `getStudiedSet`/`isMastered` in `packages/shared-constants`,
  imported never redeclared (`docs/planning/epics/epic-35.md:32-35`); not yet in the tree
  (`packages/shared-constants/src/index.d.ts`).
- **Where is the retrieval contract and its home?** → `Retriever` + `DeterministicRetriever` +
  `PhaseScope` in first-class `modules/retrieval` (C14); the older inventory places `Retriever` under
  `modules/assistant` (`docs/business/research/feature-inventory.md:102`) — the epic's
  `modules/retrieval` is the plan; a hybrid is a new impl behind the interface, not a rewrite.
- **Low-confidence fallback?** → Candidate cards, not decline+redirect: the candidate fallback covers
  fuzzy-retrieval misses, decline+redirect covers scope misses only, and AC2 bans decline+redirect
  (`feature-inventory.md:102`; L2/L6).
- **When do embeddings land?** → Not before the locked RAG-1 gate: trigger = E.2 golden set top-1 <85%
  OR ≥30% low-confidence/redirect turns; decision point before Epic 43; pgvector column reserved only
  (`docs/business/research/feature-validation-2026.md:119,150`; C16/C18).
- **Where is the golden set authored?** → Epic 34's M2 (S15/C7)
  (`docs/planning/epics/epic-34.md:15`).
- **Is `IAIQuota` in the tree?** → Not yet; Epic 34 lands it as its first story in
  `packages/shared-types` (`docs/planning/epics/epic-34.md:16`). Consumers inject a fake in tests and
  never redeclare a cap (clause 5).
- **Feedback route?** → `POST /v1/assistant/feedback` accepts and stores a "report a mistake" row
  (AC3); `ROUTE_PATTERNS` has no assistant route today (`packages/shared-constants/src/index.js`) —
  add it at BR.

Owner-only decisions:

- **Which lesson/card surfaces host the Explain slot?** A30 says "in-card Focus surface", the PO
  verdict bars it on the review/quiz Focus surfaces (`po-verdicts.md:161-162`), and the designer verdict
  wants it inline in the existing `detail` body. Recommended default: lesson/reading `detail` bodies
  only, not review/quiz (the North Star one-task surface), collapsed into the Focus chrome.
- **What "level-scaled" means.** Not determinable from research/docs (the epic's UI scope says
  "level-scaled" with no rule). Recommended default: scale the explanation to the item's HSK level
  (`WordHskLevel`/`GrammarPattern.hskLevel`) and keep its vocabulary inside HSK 1–2 words for v1.

---

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
