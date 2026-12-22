---
purpose: "ActivityEvent Substrate"
status: ratified
last-verified: 2026-12-22
type: planning
epic-status: completed
dependencies: [25, 27]
---

# Epic 32 — ActivityEvent Substrate _(Phase D substrate)_

> **Closed 2026-12-17 (32-1–32-7).** All six ACs, the carried 27-1 AC4 scratch-DB reversal and the Tier 1 + Tier 2 close evidence are recorded in the epic pack's verification artifact.

**Goal:** Land the append-only event log — the learning-behavior + AI/analytics truth spine — with retention, taxonomy, conversation events, and sample capture.

**Boundary — IN:** `ActivityEvent` (M0/M1) — Zod typed union at a single write path (`ActivityService`); retention/partition (monthly by `createdAt`, 12–24 mo TTL), no-PII (T12); taxonomy (`object.action`, past tense, in `shared-types`) + **P6 conversation events** (`conversation_started`, `conversation_turn`, `topic_coverage`, `vocab_produced`) + the **guardrail events** `speaking_session_logged` and `speaking_zero_output_flagged` (names owned here; emitted by 37) + **`account_registered`** (OI-6: registration timestamp only with the pseudonymous `user_id`, no PII; written on account creation through the single write path, never for guests — T12); index set (btree `(type, createdAt)`, GIN optional); **T20 leg-1** conversation-sample capture (low-confidence/redirect tags); `responseMs` (G2); **T18 amendment** (`experimentId`/`variant` payloads); `review_rating` events recorded inside the `SrsCardState` write transaction (`recordWithin(tx)`; decision 2026-12-22, supersedes the 2026-12-16 async wording), with its own additive migration (premise correction 2026-12-15: was "28", old numbering; re-measured 2026-12-16: 27's migrations are already shipped, so 32 adds a new migration instead of riding 27's); T11/T16 pin + parity fixture.

**Boundary — NON-GOALS (OUT):** `AICallLog` → 34 (premise correction 2026-12-15: was "29", old numbering; deliberately separate); funnels/analytics split → deferred (T18); FSRS/DSR engine → 45 (premise correction 2026-12-15: was "34", old numbering); guest server rows without consent → none (T12/Q-C, client-side v1).

**Taxonomy membership (clause 7, re-measured 2026-12-16):** the union's closed member list is authored here and must carry every event a consumer epic names: the four P6 conversation events, `speaking_session_logged` / `speaking_zero_output_flagged` (emitted by 37), `account_registered`, `review_rating` (consumed by 45), the OI-6 conversion-adjacent members (`gate_passed`, `quiz_completed`, `review_rating`, the quota-exhausted register CTA — OI-6:56 names them as already in the taxonomy), and **`pinyin_reveal_logged`** (the research's reveal-tap churn indicator, MVP-12; emitted by 40). Emitters: 37 for the guardrail pair, 40 for `pinyin_reveal_logged`; events whose source surface belongs to a closed epic (the router's track write, quiz completion, the gate pass) are wired at the single write path inside this epic's story, because those epics are closed. `track_preference_selected` and `track_switch_intent` are **not** members — Epic 47 withdrew them (its switch instrument reads 41's committed `PathTransitionEvent` rows).

**Rough AC (6):**

1. BE: `ActivityEvent` table + typed union migrated (M0/M1 additive); single write path enforced (no feature writes another's events); the write path is **non-blocking** for every event except `review_rating`: `ActivityService.record` is fire-and-forget and never fails or slows the request. `review_rating` is the one exception, written inside the SRS transaction so a committed review always has its activity row (decision 2026-12-22; see `## Decision 2026-12-22: review_rating write path`).
2. BE: retention — monthly partition + TTL/archival config; no-PII rule validated (test on event payloads).
3. BE: taxonomy includes the P6 conversation events, the guardrail events (`speaking_session_logged`, `speaking_zero_output_flagged` — emitted by 37), `pinyin_reveal_logged` (emitted by 40) and `account_registered` (OI-6; no PII; never written for guests); the closed member list also carries the OI-6 conversion-adjacent names (`gate_passed`, `quiz_completed`, the quota-exhausted register CTA), see `Taxonomy membership` above (clause 7, recorded 2026-12-16); sample capture tagged (low-confidence/redirect).
4. BE: `review_rating` events recorded at the `SrsCardState` write path — written inside the SRS transaction, not after the commit: a failed write rolls back the SRS upsert (`ReviewService.recordRating`, `recordWithin(tx)`; decision 2026-12-22, supersedes the 2026-12-16 correction) (coordination with 27 — premise correction 2026-12-15: was "28", old numbering); server-time anchor only (T16 — the parity fixture lives in Epic 45's AC2, clause 4, recorded 2026-12-16).
5. BE: T18 amendment — `experimentId`/`variant` accepted on event payloads.
6. BE: `account_registered` (OI-6) is a member of the typed union and is written through the single write path — fixture test asserts the payload carries no PII and no guest is ever written.

**Privacy note (F-02/F-07, recorded 2026-12-16):** no event payload may carry raw audio or raw PII —
tone-pair audio is ephemeral (discarded after scoring; Epic 31) and the event log stores no audio
object; `account_registered` carries the pseudonymous `user_id` only.

**UI scope:** `UI: none` (backend substrate; guest-consent UX deferred — Q-N).

**Dependencies:** needs 25 (shipped) and 27 (shipped `SrsCardState` schema and write path; 32 adds its own `ActivityEvent` migration — re-measured 2026-12-16, it cannot ride 27's shipped migration). **Must precede 34** (outcome linkage), **37** (the guardrail event names are owned here), **40** (`pinyin_reveal_logged`), **43** (conversation capture), **44** (the `experimentId`/`variant` payload), **45** (fitting harvest) and **47** (KPIs); 48 is the release gate. _(Updated 2026-12-16: 37 added; the "42/43" wording narrowed to 43, which is the conversation-capture consumer that lists 32 — the guardrail event names `speaking_session_logged` / `speaking_zero_output_flagged`, `pinyin_reveal_logged` and `account_registered` are taxonomy members owned here. Re-measured 2026-12-16: 40 and 44 added — their dependency lines list 32.)_

**Close criteria:** substrate BR/impl; Tier 1 + Tier 2 (backend type-check, full suite, backend-audit); verification artifact with the migration + the `review_rating` server-time anchor evidence (the T16 parity fixture is Epic 45's — clause 4, recorded 2026-12-16).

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

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **Which taxonomy members must exist** → the closed list is authored here; besides the four P6
  conversation events, the guardrail pair, `account_registered` and `review_rating`, it must carry the
  members other epics cite: `pinyin_reveal_logged` (the research's reveal-tap churn indicator, MVP-12;
  emitted by 40 — `docs/planning/epics/epic-40.md`) and the OI-6 conversion-adjacent names
  `gate_passed`, `quiz_completed` (OI-6:56). `track_preference_selected` and `track_switch_intent`
  are withdrawn by Epic 47 (its switch instrument reads 41's `PathTransitionEvent` rows). Emitters as
  in `Taxonomy membership` above (clause 7).
- **Zod and where the type lives** → `zod` is not a dependency in any `package.json` in the tree today,
  and `packages/shared-types` is deliberately dependency-free (its `src/index.ts` re-declares types
  locally for that reason). Default: the plain union type in `packages/shared-types`, the Zod schemas in
  the backend writer (`ActivityService`), `zod` added to the backend workspace in 32's first story.
- **`review_rating` emission** → inside the SRS transaction (decision 2026-12-22; ADR-06 async wording superseded for this event).
- **`account_registered` payload and PII** → registration timestamp + pseudonymous `user_id` only, never
  for guests (OI-6:56); the learner record keeps PII separate from `user_id` and no telemetry row carries
  raw PII (`docs/planning/epics/epic-27.md:38`; research Stage 4 Access Control & Privacy).
- **`responseMs` (G2)** → add answer-time to review and quiz events — the 2026 validation records it as
  absent today. Source: `docs/business/research/feature-validation-2026.md:88`.
- **`experimentId` / `variant` (T18 amendment)** → accepted on event payloads; the server-side flag store
  is Epic 34's, not 32's. Source: `feature-validation-2026.md:135`; OI-6:59.
- **T20 leg-1 capture** → low-confidence/redirect tags on the conversation sample; T20 = conversation
  eval capture for T2.5. Source: `feature-validation-2026.md:133`.
- **Retention and partition** → monthly partitions by `createdAt`, no-PII validated; the exact TTL inside
  the plan's 12–24-month range is the owner-only item below. `AICallLog`'s two-tier retention is 34's
  (OI-4).
- **Migration premise** → 27's migrations are shipped (`apps/backend/prisma/migrations/20261213225000_add_srs_skill_dimension`
  onward), so `ActivityEvent` adds its own additive migration (Boundary IN and Dependencies corrected
  above); the 27-1 AC4 scratch-DB reversal evidence is this epic's, with no cross-epic wait (27 closed).
- **What "single write path" means for a closed epic's surface** → events whose source surface is a
  closed epic (router track write, quiz completion, gate pass) are wired at the single write path in
  32's story; later epics (37, 41) call the write path themselves.

**Owner-only decisions:**

- **`ActivityEvent` TTL** — the plan leaves a 12–24 month range and no doc pins the value. **Default: 24
  months hard delete** (the T12 ceiling the plan cites; consistent with OI-4's 24-month aggregate tier),
  config-tunable.

---

## Decision 2026-12-22: review_rating write path

**Decision:** `review_rating` is written inside the `SrsCardState` write transaction through `ActivityService.recordWithin(tx)` (`ReviewService.recordRating`, `apps/backend/src/modules/review/services/ReviewService.ts:752`). The code already does this; no code change follows from this decision.

**Reason:** Epic 45's SRS fit reads one row per card review, and a lost async write silently drifts the fit. Epic 47's KPIs read the same rows. Writing in the same transaction means every committed review has its activity row.

**Trade-off:** a failed activity insert fails that one review. The same database fault would already fail the SRS upsert in that transaction, so the only added failure is the insert itself. AC1's non-blocking claim therefore holds for every event except `review_rating`.

**Open (flagged, not edited here):** the ADR-06 source in the research docs still describes `review_rating` as asynchronous after the commit. It needs a supersession note that points to this section.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
