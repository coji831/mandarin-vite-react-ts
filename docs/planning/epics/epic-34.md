---
purpose: "AI Gateway, Observability & Cost Governance"
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 34 — AI Gateway, Observability & Cost Governance _(E.0)_ _(Tier 1)_

**Goal:** Land the single AI seam — `IAIGateway` + `AICallLog` + prompt/Zod discipline — and enforce the P11-AMEND/L5 demo-quota cost governance that makes guest-facing AI safe.

**Boundary — IN:**

- **M1 — gateway + observability:** `IAIGateway` over `GeminiClient` (task-based routing + provider fallback); `AICallLog` (model/latency/tokens/schemaValid/fallback) with **`usageMetadata` parsing (P7 — hard prereq)**; prompt versioning (`apps/backend/src/prompts/`) + Zod-validated structured outputs applied to the 3 existing seams (mnemonics, quiz-feedback, passage-gen); server-side AI feature-flag store (T18 amendment); S11 guest AI policy codified.
- **M2 — cost governance + eval substrate:** server-side per-guest demo-quota counters (deviceUserId + IP + fingerprint, Redis short-TTL, rolled daily) + global guest-spend circuit breaker; cross-feature per-user daily generation budget via `AICallLog` (5/day precedent P14); **T20/OB6 leg-2** outcome linkage (AI-call→user-outcome: schemaValid/retrieval-hit/low-confidence/redirect) + golden-set authoring (S15/C7) + RAG-1 hit-rate/redirect-share computation **(must land before epic-43)**; `AICallLog` retention/no-PII (window = open Q4).

**Boundary — NON-GOALS (OUT):** E.1–E.5 → 42–44; retrieval seam → 42; conversation SSE → 43; structured-logging spine → 39 (soft dep — 29 needs 39's P1/P2 + its own P7); RAG embeddings → satellite (`rag-mandarin-search`); autonomous agent → satellite.

**Moved in from Epic 33 (S-02, recorded 2026-12-16):** cost-per-feature metric and **AI-cost alerting** — 33 closes first without `AICallLog`; the gateway epic owns the log and the cost surface (`cost-per-feature` from `AICallLog`, AI-cost thresholds).

**Rough AC (6):**

1. BE: all AI generation routes route through `IAIGateway`; a provider-fallback path is integration-tested (mock primary fail → fallback).
2. BE: every AI call writes an `AICallLog` row (model/latency/tokens/schemaValid/fallback; `usageMetadata` parsed — cost computable); no orphan calls.
3. BE: guest AI calls under demo quota — server counters reject over-quota (integration test on the `AICallLog`-backed counter); circuit breaker trips on the global threshold (mock).
4. BE: per-user daily generation budget enforced across mnemonics + quiz-feedback + passage-gen (P14 precedent).
5. BE: `AICallLog` carries outcome linkage + retention/no-PII (24-mo hard-delete or owner-set window); golden-set fixtures committed.
6. BE: cost-per-feature metric + AI-cost alert thresholds consume `AICallLog` (moved from Epic 33 — S-02, 2026-12-16) and feed 33's metrics surface; release gates green.

**UI scope:** `UI: none` (backend spine). _(29 defines the quota-exhausted error contract; the value-moment CTAs that consume it land with 26/31/36.)_

**Dependencies:** needs 32 (outcome linkage and taxonomy) and 33 (33 closes first; its P1/P2 structured logs must land before 34 closes, edge 33 → 34), plus 27 (shipped). **Blocks:** 31 (the scorer and the gate's moved 29-3/29-5 quota machinery), 42, 43, 44; 48 is the release gate. _(Rewritten 2026-12-16: the 33 → 34 edge and the S-02 cost move; 29 removed from the Unblocks list — the 29 → 31 re-slice moved the gate's scorer-dependent stories to Epic 31.)_

**Close criteria:** BR/impl; Tier 1 + Tier 2 (backend type-check, full suite, backend-audit); verification artifact incl. quota-enforcement evidence + circuit-breaker test. **Recommended split:** promote M2 (cost governance) to its own epic if it grows — it is coherent and independently closable.

---

## Planning reconciliation (recorded 2026-12-15)

- **Unblocks 29 added.** The dependency chain is **34 → 31 → Q11 → 29** (Epic 31 is the tone-gate
  scorer; Epic 29 blocks on its chain). The former "Unblocks: 31, 42, 43, 44" list omitted 29 and
  is updated (2026-12-15).

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
