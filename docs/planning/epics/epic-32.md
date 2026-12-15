---
purpose: "ActivityEvent Substrate"
status: ratified
last-verified: 2026-12-15
type: planning
---

# Epic 32 — ActivityEvent Substrate _(Phase D substrate)_

**Goal:** Land the append-only event log — the learning-behavior + AI/analytics truth spine — with retention, taxonomy, conversation events, and sample capture.

**Boundary — IN:** `ActivityEvent` (M0/M1) — Zod typed union at a single write path (`ActivityService`); retention/partition (monthly by `createdAt`, 12–24 mo TTL), no-PII (T12); taxonomy (`object.action`, past tense, in `shared-types`) + **P6 conversation events** (`conversation_started`, `conversation_turn`, `topic_coverage`, `vocab_produced`); index set (btree `(type, createdAt)`, GIN optional); **T20 leg-1** conversation-sample capture (low-confidence/redirect tags); `responseMs` (G2); **T18 amendment** (`experimentId`/`variant` payloads); `review_rating` events same-tx with the SrsCardState write (rides the 27 migration — premise correction 2026-12-15: was "28", old numbering); T11/T16 pin + parity fixture.

**Boundary — NON-GOALS (OUT):** `AICallLog` → 34 (premise correction 2026-12-15: was "29", old numbering; deliberately separate); funnels/analytics split → deferred (T18); FSRS/DSR engine → 45 (premise correction 2026-12-15: was "34", old numbering); guest server rows without consent → none (T12/Q-C, client-side v1).

**Rough AC (5):**

1. BE: `ActivityEvent` table + typed union migrated (M0/M1 additive); single write path enforced (no feature writes another's events).
2. BE: retention — monthly partition + TTL/archival config; no-PII rule validated (test on event payloads).
3. BE: taxonomy includes the P6 conversation events; sample capture tagged (low-confidence/redirect).
4. BE: `review_rating` events written same-tx with `SrsCardState` (coordination with 27 — premise correction 2026-12-15: was "28", old numbering); parity fixture + server-time anchor (T16).
5. BE: T18 amendment — `experimentId`/`variant` accepted on event payloads.

**UI scope:** `UI: none` (backend substrate; guest-consent UX deferred — Q-N).

**Dependencies:** needs 25 (shipped) and 27 (it rides the same migration). **Must precede 34** (outcome linkage), **42/43** (conversation capture), **45** (fitting harvest) and **47** (KPIs).

**Close criteria:** substrate BR/impl; Tier 1 + Tier 2 (backend type-check, full suite, backend-audit); verification artifact with the migration + parity evidence.

---

## Planning premise correction (recorded 2026-12-15)

- **Old-numbering residue corrected** against the dual-path rescope old→new table
  (`epics-25-49.md`): old 28 → **27** (the migration), old 29 → **34** (`AICallLog`), old 34 →
  **45** (FSRS `srs-core`). Scope unchanged; only the epic references were corrected.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
