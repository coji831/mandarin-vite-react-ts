---
purpose: "Guardian Content + Agent Contract"
status: ratified
last-verified: 2026-12-22
type: planning
epic-status: completed-with-gaps
dependencies: [27, 32, 34, 35, 42, 43]
---

# Epic 44 — Guardian Content + Agent Contract _(E.4 + E.5)_ _(Tier 1)_

**Goal:** Ship the deterministic Content-Guardian content lane + daily plan (E.4) — the end of the Tier-1 critical path. **Epic 44 closes on M1 only** (A33, owner-approved 2026-10-26; locked 2026-12-15): the M2 agent contract + machine-token infrastructure is **deferred**.

**Boundary — IN:**

- **M1 (E.4):** `POST /v1/assistant/generate/content` with deterministic Content-Guardian (vocab whitelist ⊆ studied-set, content_id existence, grammar constraints, sanitize); rule-scheduler daily plan + thin cached LLM summary; Made-for-You lesson builder (N2); nudges (rule + A/B, quiet-hours, opt-in).
- **DEFERRED — M2 (E.5), out of Boundary IN and the removed former AC4 (the current AC4 is the FE story) (A33, recorded 2026-12-16):** agent contract — `GET /v1/review/due`, `GET /v1/progress`, `GET /v1/recommendations/weak` (proposed) + **machine-token infra (G6)** — token store, scoping, rate limits; REST, not MCP (V8). Deferred — not built in v1; it returns only when the owner re-sequences it (A33: after Q11). Epic 44 does not close on it.

**Boundary — NON-GOALS (OUT):** autonomous/LangGraph agent → satellite (`agents-pinyinpal`; PinyinPal keeps the E.4 contract + Guardian); ML-bandit nudges → not v1; RAG embeddings → satellite; **the E.5 agent contract + machine-token infrastructure → deferred (A33 — out of v1; recorded in the DEFERRED note above)**.

**Rough AC (6):**

1. BE: Guardian rejects out-of-whitelist vocab + non-existent content_id (integration test); generated content sanitized.
2. BE: daily plan = rule scheduler + thin LLM summary (no autonomous agent); cached; the per-user daily budget is enforced through Epic 34's `IAIQuota` contract (one shared `AICallLog`-backed counter — no Epic 44-local cap).
3. BE: Made-for-You builder generates Guardian-validated content under Epic 34's `IAIQuota` contract (users within the per-user daily budget). The vocab whitelist comes from Epic 35's `getStudiedSet` (`packages/shared-constants`) — imported, never redeclared (moved from Epic 39, recorded 2026-12-16). The guest `made_for_you` bucket is **not v1** (BM L1): a guest-keyed server study store breaks `business-model.md:63,144` (guests are session-local). _(Edited 2026-12-22.)_
4. FE: daily-plan strip + Made-for-You surface render (story). The nudge settings control moved to Epic 46 (story 46-2), 2026-12-22.
5. BE: one nudge, in-app, rule-scheduled and evaluated at request time, with no background job and no push; opt-in default OFF; nothing sent 21:00–08:00 learner-local; A/B payload through Epic 32/34; suppressed when timezone or quiet hours are missing. Verify: 44-05 unit tests with a fixed clock. The store-backed opt-in and timezone source moved to Epic 46 (story 46-1), 2026-12-22. (Added 2026-12-21, D5/D9.)
6. BE: C17 judge on a 10 % sample of E.4 generations, charged to the system call cap (50 judge calls per UTC day) and not the learner quota, with one structured log record per judged item. Verify: 44-06 integration test on the sample rate and the log shape. (Added 2026-12-21, D6/D9.)

_AC4 removed 2026-12-16 (A33): the former AC4 ("the 3 agent-contract endpoints work under machine-token auth (scoped + rate-limited); REST contract tests") belongs to the deferred M2 and is out of v1 acceptance; the former AC5 is now AC4._

**UI scope:** `UI: daily-plan strip + Made-for-You lesson surface — design spec TBD` (E.5 = none — API + token; deferred).

**Dependencies:** needs 43, 42 (retrieval and PhaseScope), 35 (`getStudiedSet` — the AC3 whitelist), 34, 32 (the `experimentId`/`variant` payload for the A/B nudges) and 27 (stable SRS). **Blocks:** 46 (its AC4 summary is validated by this epic's Content-Guardian, added 2026-12-16) and 48 (release gate). _(35 and 32 added 2026-12-16 — AC3 imports 35's `getStudiedSet` and the A/B nudges use 32's T18 payload; both close before 44 — clauses 2, 4.)_

**Close criteria:** BR/impl + Storybook-first daily-plan/Made-for-You UI; Tier 1 + Tier 2; verification artifact incl. Guardian rejection tests. **Epic 44 closes on M1 only** — the M2 machine-token evidence is deferred with the agent contract (A33, 2026-12-16).

## Amendments in force (BR)

- **A33 — M2 deferred; M1 constrained** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  the M2 agent contract + machine-token infra is deferred (already in the DEFERRED note above; no AC
  closes on it). The **Made-for-You lesson is a `detail` archetype with a single primary CTA** — not a
  multi-CTA dashboard (`page-archetypes.md:175`, cta-slot). The deferral is locked (owner 2026-12-15)
  and supersedes OI-8's "promote 44 M2" pre-screen.

## Closure notes (recorded 2026-12-16)

- **Whitelist and quota are imports (clauses 3-4).** `getStudiedSet` is Epic 35's contract
  (`packages/shared-constants`, `epic-35.md:113`; edge 35 → 44 added above). `IAIQuota` + `AICallLog`
  are Epic 34's (`epic-34.md:16,23,28`). 44 declares no quota or mastery rule of its own; tests inject
  the fakes.
- **The Guardian is 44's own contract (clauses 3-4).** The deterministic Content-Guardian and its rule
  set (vocab whitelist ⊆ studied set, `content_id` existence, grammar constraints, sanitize) is owned
  and landed here as the epic's first story; 46's AC4 summary consumes it (edge 44 → 46 declared in
  `epic-46.md`, 2026-12-16).
- **A/B nudges need 32 + 34 (both now on the line).** `experimentId`/`variant` payload = Epic 32 (T18
  amendment, `feature-validation-2026.md:135`); server-side flag store = Epic 34 (`epic-34.md:14`).
- [x] **Gap — the Boundary-IN nudges (rule + A/B, quiet-hours, opt-in) have no AC among AC1–AC4.** Left
      open: the BR must add a nudge AC (rule-scheduled, opt-in, quiet-hours, A/B through 32/34) or move
      nudges out of Boundary IN. Recorded, not silently closed. **Resolved: AC5 and AC6, 2026-12-21.**
- [x] **Gap — C17 (S15-amended, feature-approved) is homed at epic-44** (`feature-inventory.md:105`) and is
      not in Boundary IN or the ACs today. Left open: add the E.4 question-quality spot-check at BR. **Resolved: AC5 and AC6, 2026-12-21.**
- **2026-12-21 — epic 44 completed-with-gaps.** AC1, AC2 and AC6 met; AC3 and AC4 open as not-v1 deferrals (guest `made_for_you` bucket; nudge settings control); AC5 met as code and fail-closed until the nudge opt-in store and learner timezone exist.

- **2026-12-22 re-home into Epic 46:** nudge store and timezone, Settings control and Start lesson; guest bucket not-v1 (BM L1); M2 deferred (A33). Stories 46-1 to 46-3 in `docs/epics/epic-46/`. The `epic-status` is unchanged until the gates pass.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **What does the Guardian check?** Vocab whitelist ⊆ studied set, `content_id` existence, grammar
  constraints, sanitize (Boundary IN) → `feature-validation-2026.md:78` (E.4 = `PhaseScope` + whitelist
  ⊆ unlocked + `content_id` existence; "correct provided P0-2 resolves first" — P0-2 is resolved by
  Epic 27's `CharacterMastery` projection, `feature-inventory.md:118`). _Superseded by D2 in the epic 44 plan pack._
- **Where does the whitelist come from?** Epic 35's `getStudiedSet` (`packages/shared-constants`,
  `epic-35.md:113`) — imported, never redeclared; edge 35 → 44 declared 2026-12-16 (clause 4).
- **Made-for-You layout?** `detail` archetype, one primary CTA (A33) → `page-archetypes.md:175`.
- **What are the E.4 features?** Guardian content + daily plan (C11) and Made-for-You (C13) →
  `feature-inventory.md:99,101`; daily plan = rule scheduler + thin cached LLM summary (no autonomous
  agent). A cache service exists → `apps/backend/src/shared/infrastructure/cache/CacheService.ts`
  (passage-cache precedent `ReadersService.ts:39-40`).
- **Quota?** `IAIQuota` owner 34; guests = the 5/3/1/1 AI-generation bucket, users = the per-user daily
  budget on the one shared `AICallLog`-backed counter → `epic-34.md:16,23,28`; `business-model.md:59`.
- **Is the agent contract (E.5) in the close?** No — deferred by A33 (locked 2026-12-15); AC1–AC4 do
  not mention it (clause 1). M2 evidence is not a close criterion.
- **Which routes are new?** `POST /v1/assistant/generate/content` is planned new — no `ROUTE_PATTERNS`
  entry exists today; the entry lands in `packages/shared-constants/src/index.js` with an OpenAPI
  contract test (pattern: `apps/backend/src/modules/goal-router/__tests__/goal-router-openapi.test.ts`).
  The REST envelope is `{ success, data }` → `docs/guides/conventions/backend.md:468`.
- **Idempotency of a repeat POST?** No repo convention for request-level idempotency keys (only import
  scripts are idempotent → `docs/guides/conventions/data-import-scripts.md:119`); generation seams
  charge the shared counter per call. Default: no idempotency key v1; the daily-plan summary is cached
  per user/day (see Owner-only).
- **Are A/B nudges implementable without new infra?** Yes — `experimentId`/`variant` are Epic 32's
  payload fields (`feature-validation-2026.md:95,135`); the flag store is Epic 34's (`epic-34.md:14`).
- **Does the Guardian use PhaseScope?** Yes — 42's `PhaseScope` (owner 42, closed before 43/44); it
  ranks/limits by phase metadata and never locks (`epic-42.md:19`; L2/L6).
- **Is the question-quality eval (C17) part of E.4?** Yes per the inventory —
  `feature-inventory.md:105` (S15-amendment: LLM-as-judge spot-check, ~85 % agreement +
  generate-then-validate, `research-findings-2026.md:270`); not in the ACs today (see Closure notes).

**Owner-only decisions:** _(taken 2026-12-21 by owner approval; D3 to D8 in the epic 44 plan pack)_

- **Nudge quiet hours + opt-in default** (not in research/docs) — recommended default: opt-in off
  until the learner enables it; quiet hours 21:00–08:00 learner-local; nothing sent outside the window.
- **Do nudges ship in v1?** Boundary IN says yes, AC1–AC4 say nothing — recommended default: ship one
  rule-scheduled nudge with one AC (A/B via 32/34); if the owner prefers, move nudges out of the epic.
- **Does v1 ship C17 (the LLM-as-judge spot-check)?** Feature-approved but absent from the ACs and it
  adds vendor cost — recommended default: ship on a sample (e.g. 10 % of E.4/N2 generations) under the
  daily budget.
- **Idempotency** — recommended default: no idempotency key in v1; a repeat POST re-spends the counter;
  the daily-plan summary cached per (user, UTC day).

---

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
