---
purpose: "Assistant Explain + Deterministic Retrieval Seam"
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 42 — Assistant Explain + Deterministic Retrieval Seam _(E.1)_ _(Tier 1)_

**Goal:** Ship Assistant Slot 1 (Explain) on a first-class deterministic retrieval module — cache-first, phase-scoped, no embeddings.

**Boundary — IN:** first-class `modules/retrieval` (**C14**) — `Retriever` interface + `DeterministicRetriever` (content_id → glyph → pinyin → fuzzy/NFKC → BM25) + `PhaseScope` filter + low-confidence candidate fallback; E.1 Explain slot (curated→cache→shared-DB→generate chain; per-turn token budget ~512; the per-user daily quota enforced through Epic 34's `IAIQuota` contract — one shared `AICallLog`-backed counter, **Explain generation counts in the 5/day AI-generation bucket**; `POST /v1/assistant/feedback` "report a mistake"); Explain UI surface; golden-set authoring rides 34 (S15) _(premise correction 2026-12-15: was "29", old numbering; `AICallLog`/golden-set authoring live in Epic 34's M2)_. **Guest (S-09, recorded 2026-12-16):** cache/DB-first reads (no vendor cost); on a cache miss, generation runs **under the L5 demo quota through Epic 34's `IAIQuota` contract** (L1/P11-AMEND — guest generation under quota, not reads-only; no Epic 42-local cap). The studied set is Epic 35's `getStudiedSet` (`packages/shared-constants`) — imported, never redeclared (moved from Epic 39, recorded 2026-12-16).

**Boundary — NON-GOALS (OUT):** conversation SSE → 43; RAG vector/embeddings → satellite (PinyinPal reserves the pgvector column only); suggestions → 39; Guardian content/daily-plan → 44; autonomous agent → satellite. _(Premise correction 2026-12-15: the three destination epics were old-numbering residue — conversation SSE was "31" → Epic 43, suggestions was "32" → Epic 39 (absorbs old 32), Guardian content/daily-plan was "33" → Epic 44; see [Old to new](../epics-25-49.md#old-to-new).)_

**Rough AC (5):**

1. BE: `modules/retrieval` exposes the `Retriever` interface with `DeterministicRetriever` + `PhaseScope` filter; E.1 consumes it (contract test; a future hybrid = new impl, not a rewrite).
2. BE: Explain returns cached/curated content first (no Gemini call) for known items; generation only on cache miss; phase-scoped through a **phase-priority signal** that ranks/limits content by phase metadata — **never a lock** (L2/L6; no decline + redirect) (S-09, recorded 2026-12-16).
3. BE: per-turn token budget (~512) enforced; the per-user daily quota is enforced through Epic 34's `IAIQuota` contract (the single `AICallLog`-backed counter; Explain counts in the 5/day AI-generation bucket) — no Epic 42-local cap; feedback endpoint accepts and stores.
4. FE: Explain slot renders in lesson/card (embedded, level-scaled) — story coverage.
5. Guest contract: cache/DB-first reads come first (no vendor cost); on a cache miss, generation runs under the L5 demo quota through Epic 34's `IAIQuota` contract (L1/P11-AMEND — not reads-only) (S-09, recorded 2026-12-16).

**UI scope:** `UI: Explain assistant slot (embedded, level-scaled, cache-first) + report-a-mistake affordance — design spec TBD`.

**Dependencies:** needs 34 (E.0), 35 (practice engine), 27 (content metadata for `PhaseScope`) and 39 (studied-set suggestions — old-32 suggestion surface, folded into the reader). **Blocks:** 43, 44; 48 is the release gate. _(Blocks line added 2026-12-16; premise correction 2026-12-15: "32 (studied-set coaching)" was old-numbering residue; new 32 is the ActivityEvent substrate, and old 32's suggestion surface is Epic 39; see [Old to new](../epics-25-49.md#old-to-new).)_

**Close criteria:** BR/impl + Storybook-first Explain UI; Tier 1 + Tier 2 (story tests, design audit, backend type-check); verification artifact incl. the retrieval contract test.

## Amendments in force (BR)

- **A30 — Explain slot must be mode-aware** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  keep the deterministic retrieval module (reused by 43/44); the Explain slot is an in-card Focus
  surface — it collapses into the Focus chrome rather than rendering as an always-on card, and
  definitions are L2-only. Applied at BR time; the amendment wins where it conflicts with the body.

---

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
