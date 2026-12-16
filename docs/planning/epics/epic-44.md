---
purpose: "Guardian Content + Agent Contract"
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 44 — Guardian Content + Agent Contract _(E.4 + E.5)_ _(Tier 1)_

**Goal:** Ship the deterministic Content-Guardian content lane + daily plan (E.4) — the end of the Tier-1 critical path. **Epic 44 closes on M1 only** (A33, owner-approved 2026-10-26; locked 2026-12-15): the M2 agent contract + machine-token infrastructure is **deferred**.

**Boundary — IN:**

- **M1 (E.4):** `POST /v1/assistant/generate/content` with deterministic Content-Guardian (vocab whitelist ⊆ studied-set, content_id existence, grammar constraints, sanitize); rule-scheduler daily plan + thin cached LLM summary; Made-for-You lesson builder (N2); nudges (rule + A/B, quiet-hours, opt-in).
- **DEFERRED — M2 (E.5), out of Boundary IN and the removed former AC4 (the current AC4 is the FE story) (A33, recorded 2026-12-16):** agent contract — `GET /v1/review/due`, `GET /v1/progress`, `GET /v1/recommendations/weak` (proposed) + **machine-token infra (G6)** — token store, scoping, rate limits; REST, not MCP (V8). Deferred — not built in v1; it returns only when the owner re-sequences it (A33: after Q11). Epic 44 does not close on it.

**Boundary — NON-GOALS (OUT):** autonomous/LangGraph agent → satellite (`agents-pinyinpal`; PinyinPal keeps the E.4 contract + Guardian); ML-bandit nudges → not v1; RAG embeddings → satellite; **the E.5 agent contract + machine-token infrastructure → deferred (A33 — out of v1; recorded in the DEFERRED note above)**.

**Rough AC (4):**

1. BE: Guardian rejects out-of-whitelist vocab + non-existent content_id (integration test); generated content sanitized.
2. BE: daily plan = rule scheduler + thin LLM summary (no autonomous agent); cached; the per-user daily budget is enforced through Epic 34's `IAIQuota` contract (one shared `AICallLog`-backed counter — no Epic 44-local cap).
3. BE: Made-for-You builder generates Guardian-validated content under Epic 34's `IAIQuota` contract (guest = the 5/3/1/1 AI-generation bucket via the shared counter; users within the per-user daily budget). The vocab whitelist comes from Epic 35's `getStudiedSet` (`packages/shared-constants`) — imported, never redeclared (moved from Epic 39, recorded 2026-12-16).
4. FE: daily-plan strip + Made-for-You surface render (story).

_AC4 removed 2026-12-16 (A33): the former AC4 ("the 3 agent-contract endpoints work under machine-token auth (scoped + rate-limited); REST contract tests") belongs to the deferred M2 and is out of v1 acceptance; the former AC5 is now AC4._

**UI scope:** `UI: daily-plan strip + Made-for-You lesson surface — design spec TBD` (E.5 = none — API + token; deferred).

**Dependencies:** needs 43, 42 (retrieval and PhaseScope), 34 and 27 (stable SRS). **Blocks:** 48 (release gate).

**Close criteria:** BR/impl + Storybook-first daily-plan/Made-for-You UI; Tier 1 + Tier 2; verification artifact incl. Guardian rejection tests. **Epic 44 closes on M1 only** — the M2 machine-token evidence is deferred with the agent contract (A33, 2026-12-16).

---

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
