---
purpose: "AI Gateway, Observability & Cost Governance"
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 34 — AI Gateway, Observability & Cost Governance _(E.0)_ _(Tier 1)_

**Goal:** Land the single AI seam — `IAIGateway` + `AICallLog` + prompt/Zod discipline — and enforce the P11-AMEND/L5 demo-quota cost governance that makes guest-facing AI safe. **Epic 34 owns the quota table, the one shared counter, the `IAIQuota` contract and `AICallLog` retention** (S-10, recorded 2026-12-16).

**Boundary — IN:**

- **M1 — gateway + observability:** `IAIGateway` over `GeminiClient` (task-based routing + provider fallback); `AICallLog` (model/latency/tokens/schemaValid/fallback) with **`usageMetadata` parsing (P7 — hard prereq)**; prompt versioning (`apps/backend/src/prompts/`) + Zod-validated structured outputs applied to the 3 existing seams (mnemonics, quiz-feedback, passage-gen); server-side AI feature-flag store (T18 amendment); S11 guest AI policy codified.
- **M2 — cost governance + eval substrate:** server-side per-guest demo-quota counters (deviceUserId + IP + fingerprint, Redis short-TTL, rolled daily) + global guest-spend circuit breaker; **one** unified cross-feature per-user daily generation counter at the `AICallLog` write path (`aicall:<userId>:<date>`) — the single counter Epics 42/43/44/46 consume; TTS generated-audio quota + counter on the same machinery (OI-3); **T20/OB6 leg-2** outcome linkage (AI-call→user-outcome: schemaValid/retrieval-hit/low-confidence/redirect) + golden-set authoring (S15/C7) + RAG-1 hit-rate/redirect-share computation **(must land before epic-43)**; `AICallLog` retention/no-PII per **OI-4** (two-tier — see below).
- **First story — `IAIQuota` seam contract (closure clause 3):** `IAIQuota` in `packages/shared-types` — the one typed quota contract every AI feature consumes (per-user daily generation quota; per-guest demo quotas per feature; TTS quota; breaker state). Consumers (31, 42, 43, 44, 46) inject a fake in tests and never redeclare a local cap.
- **`AICallLog` retention — OI-4 two-tier:** 6 months full payload (prompt/response text) → truncate to non-PII aggregates (tokens, latency, `schemaValid`, fallback, cost, outcome linkage) → 24-month hard-delete of the aggregates; monthly partitions by `createdAt` + a scheduled drop job; no-PII validated. **Privacy note (F-02, recorded 2026-12-16):** `AICallLog` stores no raw audio — tone-pair audio is ephemeral (discarded immediately after the score; Epic 31), so the log and the aggregate tier retain the score and metadata only.

**Quota table — the ratified numbers, owned here (S-10, recorded 2026-12-16):**

| Feature                                                                               | Guest demo quota            | Registered user                              |
| ------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------- |
| AI generation — one bucket (Explain, mnemonics, quiz-feedback, passage, Made-for-You) | 5 / 3 / 1 / 1 per day       | per-user daily budget via `AICallLog` (OI-5) |
| ASR speaking (A1 shadowing + A2 read-aloud)                                           | 3 + 3 tries/day             | free scoring                                 |
| Conversation (E.2)                                                                    | 1 session ≤ 5 turns/day     | free                                         |
| TTS generated audio (cache-first reads stay free)                                     | 2 generated-audio calls/day | —                                            |

**Explain generation counts in the 5/day AI-generation bucket** (locked 2026-12-16). The per-epic caps in 42/43/44/46 are removed — those epics consume `IAIQuota` (owner: 34) and this table.

**Boundary — NON-GOALS (OUT):** E.1–E.5 → 42–44; retrieval seam → 42; conversation SSE → 43; structured-logging spine → 33 (soft dep — 33's P1/P2 must land before 34 closes; own P7); RAG embeddings → satellite (`rag-mandarin-search`); autonomous agent → satellite. _(Corrected 2026-12-16: "39 (soft dep — 29 needs 39's P1/P2 + its own P7)" was old-numbering residue — old 39 → new 33 (observability), old 29 → this epic (34); the 33 → 34 edge is above.)_

**Moved in from Epic 33 (S-02, recorded 2026-12-16):** cost-per-feature metric and **AI-cost alerting** — 33 closes first without `AICallLog`; the gateway epic owns the log and the cost surface (`cost-per-feature` from `AICallLog`, AI-cost thresholds).

**Rough AC (6):**

1. BE: all AI generation routes route through `IAIGateway`; a provider-fallback path is integration-tested (mock primary fail → fallback).
2. BE: every AI call writes an `AICallLog` row (model/latency/tokens/schemaValid/fallback; `usageMetadata` parsed — cost computable); no orphan calls.
3. BE: guest demo quotas in the quota table (AI generation 5/3/1/1, ASR 3+3, conversation 1 session ≤ 5 turns, TTS 2 generated-audio calls/day) are server-enforced — counters reject over-quota (integration test on the counter); the global guest-spend circuit breaker trips on its threshold (mock).
4. BE: the single `IAIQuota` contract (`packages/shared-types`) + one `AICallLog`-backed per-user counter enforce the per-user daily generation budget across every AI generation feature (Explain in the 5/day bucket, mnemonics, quiz-feedback, passage-gen, Made-for-You) — a two-feature integration test proves the second feature sees the first's spend; no epic-local cap exists.
5. BE: `AICallLog` carries outcome linkage + the OI-4 two-tier retention (6-month full payload → non-PII aggregates → 24-month hard-delete; monthly partitions + drop job) + no-PII validation; golden-set fixtures committed.
6. BE: cost-per-feature metric + AI-cost alert thresholds consume `AICallLog` (moved from Epic 33 — S-02, 2026-12-16) and feed 33's metrics surface; release gates green.

**UI scope:** `UI: none` (backend spine). _(34 defines the quota-exhausted error contract; the value-moment CTAs that consume it land with 31/43 — corrected 2026-12-16: was "29 … 26/31/36", old numbering; old 29 → 34, old 31 → 43, old 36 → 31.)_

**Dependencies:** needs 32 (outcome linkage and taxonomy) and 33 (33 closes first; its P1/P2 structured logs must land before 34 closes, edge 33 → 34), plus 27 (shipped). **Blocks:** 31 (the scorer and the gate's moved 29-3/29-5 quota machinery), 42, 43, 44 and 46 (its LLM summary consumes `IAIQuota`); 48 is the release gate. _(Rewritten 2026-12-16: the 33 → 34 edge and the S-02 cost move; 29 removed from the Unblocks list — the 29 → 31 re-slice moved the gate's scorer-dependent stories to Epic 31; 46 added — its dependency line lists 34.)_

**Close criteria:** BR/impl; Tier 1 + Tier 2 (backend type-check, full suite, backend-audit); verification artifact incl. quota-table enforcement evidence, circuit-breaker test, the two-feature shared-counter test and the retention drop-job evidence. **Recommended split:** promote M2 (cost governance) to its own epic if it grows — it is coherent and independently closable.

---

## Planning reconciliation (recorded 2026-12-15)

- **Unblocks 29 added.** The dependency chain is **34 → 31 → Q11 → 29** (Epic 31 is the tone-gate
  scorer; Epic 29 blocks on its chain). The former "Unblocks: 31, 42, 43, 44" list omitted 29 and
  is updated (2026-12-15). _(Superseded 2026-12-16: the 29 → 31 re-slice retired the `34 → 31 → Q11 → 29`
  close chain — Epic 29 closes on its shipped M1; Epic 31 still needs 34, and Epic 46 now consumes
  `IAIQuota` too.)_

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
