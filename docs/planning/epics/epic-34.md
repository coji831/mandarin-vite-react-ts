---
purpose: "AI Gateway, Observability & Cost Governance"
status: ratified
last-verified: 2026-12-18
type: planning
epic-status: completed
dependencies: [32, 33]
---

# Epic 34 — AI Gateway, Observability & Cost Governance _(E.0)_ _(Tier 1)_

> **Closed 2026-12-18 (34-1–34-12).** All six ACs and the Tier 1 + Tier 2 close evidence are recorded in the epic pack's verification artifact ([`docs/epics/epic-34/verification-artifact-34-12.md`](../../epics/epic-34/verification-artifact-34-12.md)).

**Goal:** Land the single AI seam — `IAIGateway` + `AICallLog` + prompt/Zod discipline — and enforce the P11-AMEND/L5 demo-quota cost governance that makes guest-facing AI safe. **Epic 34 owns the quota table, the one shared counter, the `IAIQuota` contract and `AICallLog` retention** (S-10, recorded 2026-12-16).

**Boundary — IN:**

- **M1 — gateway + observability:** `IAIGateway` over `GeminiClient` (task-based routing + provider fallback); `AICallLog` (model/latency/tokens/schemaValid/fallback) with **`usageMetadata` parsing (P7 — hard prereq)**; prompt versioning (`apps/backend/src/prompts/`) + Zod-validated structured outputs applied to the 3 existing seams (mnemonics, quiz-feedback, passage-gen); server-side AI feature-flag store (T18 amendment); S11 guest AI policy codified.
- **M2 — cost governance + eval substrate:** server-side per-guest demo-quota counters for the AI features (deviceUserId + IP + fingerprint, Redis short-TTL, rolled daily — the ASR guest attempt budget is 31's own counter) + global guest-spend circuit breaker; **one** unified cross-feature per-user daily generation counter at the `AICallLog` write path (`aicall:<userId>:<date>`) — the single counter Epics 42/43/44/46 consume; TTS generated-audio quota + counter on the same machinery (OI-3); **T20/OB6 leg-2** outcome linkage (AI-call→user-outcome: schemaValid/retrieval-hit/low-confidence/redirect) + golden-set authoring (S15/C7) + RAG-1 hit-rate/redirect-share computation, **built and tested on the committed golden-set/fixture outcome rows (clause 5) — the live outcome rows arrive with 42/43, so the old "(must land before epic-43)" is a start-order note, not a close condition (corrected 2026-12-16)**; `AICallLog` retention/no-PII per **OI-4** (two-tier — see below).
- **First story — `IAIQuota` seam contract (closure clause 3):** `IAIQuota` in `packages/shared-types` — the one typed quota contract every AI feature consumes (per-user daily generation quota; per-guest demo quotas for the AI features; TTS quota; breaker state). Consumers (42, 43, 44, 46) inject a fake in tests and never redeclare a local cap. The same first story lands the quota-exhausted error contract in `ERROR_MESSAGES` (`packages/shared-constants/src/index.js:154`) — 34 owns the code, 43 consumes it — and the `IAIQuota` consume takes the caller's `Idempotency-Key` so a retried request charges once (the request idempotency store itself is the caller's). (Seam detail recorded 2026-12-16, clauses 3–4.) _(Re-measured 2026-12-17: the ASR guest attempt budget is Epic 31's own (`toneGateAttemptBudget` + its counter), not an `IAIQuota` consumer — 31 is out of the consumers list.)_
- **`AICallLog` retention — OI-4 two-tier:** 6 months full payload (prompt/response text) → truncate to non-PII aggregates (tokens, latency, `schemaValid`, fallback, cost, outcome linkage) → 24-month hard-delete of the aggregates; monthly partitions by `createdAt` + a scheduled drop job; no-PII validated. **Privacy note (F-02, recorded 2026-12-16):** `AICallLog` stores no raw audio — tone-pair audio is ephemeral (discarded immediately after the score; Epic 31), so the log and the aggregate tier retain the score and metadata only.

**Quota table — the ratified numbers, owned here (S-10, recorded 2026-12-16):**

| Feature                                                                                                  | Guest demo quota            | Registered user                              |
| -------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------- |
| AI generation — one bucket (Explain, mnemonics, quiz-feedback, passage, Made-for-You, exam-prep summary) | 5 / 3 / 1 / 1 per day       | per-user daily budget via `AICallLog` (OI-5) |
| Conversation (E.2)                                                                                       | 1 session ≤ 5 turns/day     | free                                         |
| TTS generated audio (cache-first reads stay free)                                                        | 2 generated-audio calls/day | —                                            |

**Explain generation counts in the 5/day AI-generation bucket** (locked 2026-12-16), and so does the
**exam-prep LLM summary** (46 AC4 — the same bucket, no separate row; recorded 2026-12-16 from 46's
`Owner-only decisions` default). The per-epic caps in 42/43/44/46 are removed — those epics consume `IAIQuota` (owner: 34) and this table.

**The ASR speaking row (guest 3 + 3 tries/day) is Epic 31's own guest attempt budget** — 31 owns the counter
(`toneGateAttemptBudget`); `IAIQuota` and this table do not carry it (recorded 2026-12-17: the `34 → 31`
dependency was removed so every epic's dependencies sit behind it — `epics-25-49.md` Build sequence).

**Boundary — NON-GOALS (OUT):** E.1–E.5 → 42–44; retrieval seam → 42; conversation SSE → 43; structured-logging spine → 33 (soft dep — 33's P1/P2 must land before 34 closes; own P7); RAG embeddings → satellite (`rag-mandarin-search`); autonomous agent → satellite. _(Corrected 2026-12-16: "39 (soft dep — 29 needs 39's P1/P2 + its own P7)" was old-numbering residue — old 39 → new 33 (observability), old 29 → this epic (34); the 33 → 34 edge is above.)_

**Moved in from Epic 33 (S-02, recorded 2026-12-16):** cost-per-feature metric and **AI-cost alerting** — 33 closes first without `AICallLog`; the gateway epic owns the log and the cost surface (`cost-per-feature` from `AICallLog`, AI-cost thresholds).

**Rough AC (6):**

1. BE: all AI generation routes route through `IAIGateway`; a provider-fallback path is integration-tested (mock primary fail → fallback).
2. BE: every AI call writes an `AICallLog` row (model/latency/tokens/schemaValid/fallback; `usageMetadata` parsed — cost computable); no orphan calls.
3. BE: guest demo quotas in the quota table (AI generation 5/3/1/1, ASR 3+3, conversation 1 session ≤ 5 turns, TTS 2 generated-audio calls/day) are server-enforced — counters reject over-quota (integration test on the counter); the global guest-spend circuit breaker trips on its threshold (mock).
4. BE: the single `IAIQuota` contract (`packages/shared-types`) + one `AICallLog`-backed per-user counter enforce the per-user daily generation budget across every AI generation feature (Explain in the 5/day bucket, mnemonics, quiz-feedback, passage-gen, Made-for-You) — a two-feature integration test proves the second feature sees the first's spend; no epic-local cap exists.
5. BE: `AICallLog` carries outcome linkage + the OI-4 two-tier retention (6-month full payload → non-PII aggregates → 24-month hard-delete; monthly partitions + drop job) + no-PII validation; golden-set fixtures committed.
6. BE: cost-per-feature metric + AI-cost alert thresholds consume `AICallLog` (moved from Epic 33 — S-02, 2026-12-16) and are exposed on 34's own cost surface (a route 34 adds to `ROUTE_PATTERNS` as part of its first story; 33 has closed earlier without `AICallLog` and its metrics endpoint is not modified — clauses 1 and 4; corrected 2026-12-16: "feed 33's metrics surface" would require extending a closed epic's surface); release gates green.

**UI scope:** `UI: none` (backend spine). _(34 defines the quota-exhausted error contract; the value-moment CTAs that consume it land with 31/43 — corrected 2026-12-16: was "29 … 26/31/36", old numbering; old 29 → 34, old 31 → 43, old 36 → 31.)_

**Dependencies:** needs 32 (outcome linkage and taxonomy) and 33 (33 closes first; its P1/P2 structured logs must land before 34 closes, edge 33 → 34). **Blocks:** 42, 43, 44 and 46 (its LLM summary consumes `IAIQuota`); 48 is the release gate. _(Re-measured 2026-12-17: 31 removed from Blocks and the 34 → 31 edge deleted — 31 owns the ASR guest attempt budget itself (`toneGateAttemptBudget` + its counter), so 34 is no longer a dependency of 31.)_ _(Rewritten 2026-12-16: the 33 → 34 edge and the S-02 cost move; 29 removed from the Unblocks list — the 29 → 31 re-slice moved the gate's scorer-dependent stories to Epic 31; 46 added — its dependency line lists 34. 27 removed from this line 2026-12-16 — clause 2: no 34 story consumes a 27 artefact, and the roadmap row already reads `needs 32, 33`.)_

**Close criteria:** BR/impl; Tier 1 + Tier 2 (backend type-check, full suite, backend-audit); verification artifact incl. quota-table enforcement evidence, circuit-breaker test, the two-feature shared-counter test and the retention drop-job evidence. **Recommended split:** promote M2 (cost governance) to its own epic if it grows — it is coherent and independently closable. _(Recorded 2026-12-16: OI-8's mechanical promotion rule pre-screens 34-M2 for promotion to its own epic — distinct enforcement seam, hard dependency for 31 — and applies at BR time with no owner round-trip (`open-items-oi-1-10.md:72`). If promoted, the `IAIQuota` first story moves with M2 and the consumer edges (31, 42, 43, 44, 46) follow the contract's new home; the closure contract is unchanged either way — each epic closes on its own stories, clause 1.)_

---

## Planning reconciliation (recorded 2026-12-15)

- **Unblocks 29 added.** The dependency chain is **34 → 31 → Q11 → 29** (Epic 31 is the tone-gate
  scorer; Epic 29 blocks on its chain). The former "Unblocks: 31, 42, 43, 44" list omitted 29 and
  is updated (2026-12-15). _(Superseded 2026-12-16: the 29 → 31 re-slice retired the `34 → 31 → Q11 → 29`
  close chain — Epic 29 closes on its shipped M1; Epic 31 still needs 34, and Epic 46 now consumes
  `IAIQuota` too.)_

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **The quota numbers** → ratified defaults: AI generation 5/3/1/1 per day, ASR 3+3 tries/day (3× A1 +
  3× A2), conversation 1 session ≤ 5 turns/day, TTS 2 generated-audio calls/day. Source:
  `docs/business/business-model.md:59-62,104,164`; `docs/planning/open-items-oi-1-10.md:21` (OI-2, closed
  at planning time), `:29` (OI-3, TTS 2/day).
- **Which number belongs to which feature** → not pinned by any doc (the business model lists the four
  features in one order and the four numbers in the same order); the positional reading is mnemonics 5 ·
  quiz-feedback 3 · passage 1 · Made-for-You 1, and Explain counts in the 5/day bucket (locked
  2026-12-16; `epic-42.md` AC3). Owner-only item below.
- **Registered-user budget, guest breaker and trip behaviour** → the registered user has a per-user daily
  token budget (100k input / 50k output, ≈$0.10–0.30/user/day at Flash-Lite), not a generation count;
  counters `aicall:<userId>:<date>` and `guestspend:<date>` at the `AICallLog` write path; guest breaker
  $10/day aggregate, on trip the guest breaker flips "guest-ai-cache-only" for the rest of the UTC day;
  per-user over-budget returns 429 with "register/lift quota" copy, no paywall; values in the flag store,
  pre-costing defaults marked recalibrate post-34. `business-model.md:199-200` still lists the two cost
  rows OPEN — OI-5 resolved them as planning defaults, so treat those as the numbers. Source: OI-5:45-52.
- **The $0.12/hr voice cap is a ceiling, not a price** → Azure standard STT is $1/audio hr (~$0.0167/min;
  F0 free tier 5 hrs/mo), Gemini audio $0.50–1.00/M tokens — well under the $0.12/hr planning figure
  (≈7× Azure raw STT headroom). Source: `business-model.md:114,123`;
  `docs/business/research/research-findings-2026.md:320-324`.
- **OI-4 two-tier retention and the log's shape** → 6 months full payload (prompt/response text) →
  truncate to non-PII aggregates (tokens, latency, `schemaValid`, fallback, cost, outcome linkage) →
  24-month hard delete of aggregates; monthly partitions by `createdAt` + a scheduled drop job; the
  continuous fine-tune harvest was dropped with A35 (old epic-35); no raw audio is stored (Epic 31
  ephemeral audio). OB6: OTel GenAI-semconv-aligned shape + own retention/no-PII + `GeminiClient`
  `usageMetadata` parsing + AI-call→user-outcome linkage. Source: OI-4:37-40; `feature-validation-2026.md:129`.
- **Model pin** → Gemini 3.x only (3.1 Pro for quality, 3.5 Flash-Lite as the cheap workhorse); the 2.5
  family retired Oct 16 2026. Source: `business-model.md:112`; `research-findings-2026.md:315,324`.
- **Existing seams and the new files** → `GeminiClient` is at
  `apps/backend/src/shared/infrastructure/external/GeminiClient.ts:39`; `usageMetadata` is parsed nowhere
  yet; `apps/backend/src/prompts/` does not exist (34 creates it); the three existing AI seams are
  `ROUTE_PATTERNS.mnemonics` (`/v1/mnemonics`), `quizFeedback` (`/v1/quiz/feedback`) and
  `readersGenerate` (`/v1/readers/generate`). Source: `packages/shared-constants/src/index.js:7`.
- **Zod** → not a dependency in any `package.json` today; `packages/shared-types` is kept
  dependency-free, so the plain `IAIQuota` type goes there and the Zod schemas live in the backend (add
  `zod` to the backend workspace in the first story).
- **S11 guest AI policy** → the existing generation seams are already `requireAuth` (S11 verified in
  code); P11-AMEND lets guests incur bounded vendor cost under the demo quota; the two TTS surfaces were
  the only flip-candidates and are Epic 25's verification (OI-3). Source: `feature-inventory.md:37`;
  `business-model.md:158`.
- **What counts in "guest spend"** → the ratified quota set governs worst-case guest spend across ASR, AI
  generation, conversation and TTS (`business-model.md:104-106`), so the $10/day breaker must see ASR and
  TTS cost too: default is one `AICallLog`/counter write path for every vendor-billed call (ASR/TTS rows
  carry zero token counts and the per-call cost).
- **Cost-per-feature and its surface** → cost per AI surface = tokens × the pinned model rate (rates in
  the flag store, OI-5:48) + per-call voice cost; 34 owns the cost metric and AI-cost alerting and
  exposes them on its own route (S-02; AC6), because 33 closed earlier without `AICallLog`.
- **OI-8 applies to M2** → the mechanical promotion rule pre-screens 34-M2 for promotion to its own epic
  (distinct enforcement seam, hard dependency for 31) and applies at BR time with no owner round-trip.
  Source: OI-8:72.

**Owner-only decisions:**

- **Confirm the 5/3/1/1 per-feature mapping.** **Default: positional as written — mnemonics 5,
  quiz-feedback 3, passage 1, Made-for-You 1; Explain draws on the 5/day bucket (locked 2026-12-16);
  every guest AI generation decrements one shared guest counter.**
- **AI-cost alert threshold figure** (the alert level, not the $10/day breaker cap, which OI-5 sets).
  **Default: alert at 80% of the $10/day guest-spend breaker, and at 2× the trailing 7-day mean per
  feature; values in the flag store, calibrated at the first post-34 costing pass.**

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
