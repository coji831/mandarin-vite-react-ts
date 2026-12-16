---
purpose: "ActivityEvent Substrate"
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 32 — ActivityEvent Substrate _(Phase D substrate)_

**Goal:** Land the append-only event log — the learning-behavior + AI/analytics truth spine — with retention, taxonomy, conversation events, and sample capture.

**Boundary — IN:** `ActivityEvent` (M0/M1) — Zod typed union at a single write path (`ActivityService`); retention/partition (monthly by `createdAt`, 12–24 mo TTL), no-PII (T12); taxonomy (`object.action`, past tense, in `shared-types`) + **P6 conversation events** (`conversation_started`, `conversation_turn`, `topic_coverage`, `vocab_produced`) + the **guardrail events** `speaking_session_logged` and `speaking_zero_output_flagged` (names owned here; emitted by 37) + **`account_registered`** (OI-6: registration timestamp only with the pseudonymous `user_id`, no PII; written on account creation through the single write path, never for guests — T12); index set (btree `(type, createdAt)`, GIN optional); **T20 leg-1** conversation-sample capture (low-confidence/redirect tags); `responseMs` (G2); **T18 amendment** (`experimentId`/`variant` payloads); `review_rating` events same-tx with the SrsCardState write (rides the 27 migration — premise correction 2026-12-15: was "28", old numbering); T11/T16 pin + parity fixture.

**Boundary — NON-GOALS (OUT):** `AICallLog` → 34 (premise correction 2026-12-15: was "29", old numbering; deliberately separate); funnels/analytics split → deferred (T18); FSRS/DSR engine → 45 (premise correction 2026-12-15: was "34", old numbering); guest server rows without consent → none (T12/Q-C, client-side v1).

**Rough AC (6):**

1. BE: `ActivityEvent` table + typed union migrated (M0/M1 additive); single write path enforced (no feature writes another's events); the write path is **non-blocking** — telemetry never fails or slows the request (fire-and-forget/async; ADR-06, F-15, recorded 2026-12-16).
2. BE: retention — monthly partition + TTL/archival config; no-PII rule validated (test on event payloads).
3. BE: taxonomy includes the P6 conversation events, the guardrail events (`speaking_session_logged`, `speaking_zero_output_flagged` — emitted by 37) and `account_registered` (OI-6; no PII; never written for guests); sample capture tagged (low-confidence/redirect).
4. BE: `review_rating` events written same-tx with `SrsCardState` (coordination with 27 — premise correction 2026-12-15: was "28", old numbering); parity fixture + server-time anchor (T16).
5. BE: T18 amendment — `experimentId`/`variant` accepted on event payloads.
6. BE: `account_registered` (OI-6) is a member of the typed union and is written through the single write path — fixture test asserts the payload carries no PII and no guest is ever written.

**Privacy note (F-02/F-07, recorded 2026-12-16):** no event payload may carry raw audio or raw PII —
tone-pair audio is ephemeral (discarded after scoring; Epic 31) and the event log stores no audio
object; `account_registered` carries the pseudonymous `user_id` only.

**UI scope:** `UI: none` (backend substrate; guest-consent UX deferred — Q-N).

**Dependencies:** needs 25 (shipped) and 27 (it rides the same migration). **Must precede 34** (outcome linkage), **37** (the guardrail event names are owned here), **43** (conversation capture), **45** (fitting harvest) and **47** (KPIs); 48 is the release gate. _(Updated 2026-12-16: 37 added; the "42/43" wording narrowed to 43, which is the conversation-capture consumer that lists 32 — the guardrail event names `speaking_session_logged` / `speaking_zero_output_flagged` and `account_registered` are taxonomy members owned here.)_

**Close criteria:** substrate BR/impl; Tier 1 + Tier 2 (backend type-check, full suite, backend-audit); verification artifact with the migration + parity evidence.

---

## Planning premise correction (recorded 2026-12-15)

- **Old-numbering residue corrected** against the dual-path rescope old→new table
  (`epics-25-49.md`): old 28 → **27** (the migration), old 29 → **34** (`AICallLog`), old 34 →
  **45** (FSRS `srs-core`). Scope unchanged; only the epic references were corrected.

---

## Incoming from Epic 27 (recorded 2026-12-16)

- **27-1 AC4 — migration reversal on a scratch DB (S-16 owner assignment).** Epic 27's deferred
  verification gap (no scratch database at its close) was assigned to this epic as migration-substrate
  verification (Epic 27 `## Planning reconciliation (recorded 2026-12-15)`): prove the 27 migration
  reverses cleanly on a scratch DB.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
