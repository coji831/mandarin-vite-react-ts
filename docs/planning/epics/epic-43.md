---
purpose: "Assistant Conversation (Text SSE)"
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed
dependencies: [32, 34, 35, 42]
---

# Epic 43 — Assistant Conversation (Text SSE) _(E.2)_ _(Tier 1)_

**Goal:** Ship the streaming conversation surface — auth + guest demo-quota (1 session ≤ 5 turns/day), read-only `Retriever` tools, and land the RAG-1/FV14 decision point before close.

**Boundary — IN:** SSE conversation (NestJS `@Sse`); Redis short-TTL conv memory (`assistant:conv:<user>:<session>`, no `AssistantConversation` model v1); auth-only + guest under demo quota (**P10/P16 re-framed** — no longer hidden; the **1 session ≤ 5 turns/day** guest cap is enforced through Epic 34's `IAIQuota` contract — the one shared `AICallLog`-backed quota machinery, no Epic 43-local counter); read-only tools reusing the `Retriever` interface (injection-safe, no write surface); per-turn token budget ~1024; **RAG-1 instrumentation + FV14 decision** (hit-rate/redirect-share from 34's `AICallLog` + 32's conversation capture — premise correction 2026-12-15: was "29's" and "38's", old numbering; `AICallLog` is Epic 34, conversation capture is Epic 32) — decision recorded in the close artifact.

**Boundary — NON-GOALS (OUT):** voice/video/avatar → not v1; autonomous agent → satellite (`agents-pinyinpal`); RAG embeddings build → satellite (decision made here, build there if fired).

**Rough AC (5):**

1. BE: SSE streams tokens; session memory TTL'd in Redis; reconnect-safe client (`sseClient.ts`).
2. BE: guests capped at 1 session ≤ 5 turns/day through Epic 34's `IAIQuota` contract (server-enforced, integration test on the shared `AICallLog`-backed counter — no Epic 43-local cap); registered users within 34's per-user daily budget.
3. BE: read-only tools call only `Retriever`-based reads; no write surface exposed to the model (prompt-injection test).
4. FE: conversation panel renders streaming turns + guest turn counter; story/e2e.
5. BE: RAG-1 trigger computed from outcome linkage + conversation capture; fire-vs-hold recorded (FV14) in the close artifact.

**UI scope:** `UI: conversation chat panel (SSE streaming, text) + guest turn counter/demo-quota notice — design spec TBD`.

**Dependencies:** needs 42 (Retriever reuse), 34 (outcome linkage and quota), 35 (`getStudiedSet` for the context snapshot; added 2026-12-16) and 32 (conversation-sample capture). Lands on NestJS. **Blocks:** 44; 48 is the release gate. _(35 added 2026-12-16 — the AS12 snapshot imports 35's `getStudiedSet`; edge legal, 35 closes before 42 — clauses 2, 4.)_

**Close criteria:** BR/impl + Storybook-first chat UI; Tier 1 + Tier 2; verification artifact recording the **RAG-1/FV14 decision** (explicitly an AC — cannot close without it).

## Amendments in force (BR)

- **A31 — gate the spec on the #11 decision** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  before the conversation panel is specced, record the composition/portals decision (extract
  `useFocusTrap` vs adopt Radix). The panel is the first compositional Focus surface and cannot be
  specced against a pattern that does not exist. Applied at BR time; the amendment wins where it
  conflicts with the body.
- **A31 resolved 2026-12-16 — the #11 decision is already recorded (ADR-013, 2026-10-26).** The
  composition/portals item (fundamental #11) was settled as **extract the shared `useFocusTrap`, do
  not adopt Radix** (`docs/guides/adr/composition-portals-focus.md`; `uiux-fundamentals.md:42`). The hook is in
  the tree (`apps/frontend/src/shared/hooks/useFocusTrap.ts`, already used by `HubSheet`); the panel
  is a `detail` route (not a modal, no portal) and may name only registry components (ADR-013 §2-3).
  `Modal` is now `@coji831/spine-react`'s and owns its own focus/inert/portal behaviour, so no local
  `Modal` retrofit remains. A31 gates nothing; the spec proceeds at BR.

## Closure notes (recorded 2026-12-16)

- **Seam contracts are imports, not builds (clauses 3-5).** `IAIQuota` + `AICallLog` (owner 34, first
  story — `epic-34.md:16`), `Retriever`/`PhaseScope` (owner 42) and `ActivityEvent` + the P6
  conversation events + T20 conversation-sample capture (owner 32) all close before 43 on the DAG.
  43 imports them and its tests inject the fake/fixture; it declares no contract of its own.
- **No dependency on 44's deferred M2 (clause 1).** The E.5 routes (`GET /v1/review/due`,
  `/v1/progress`, `/v1/recommendations/weak`) are deferred by A33. 43 assembles the learner-context
  snapshot (AS12/C15) in-process from closed contracts — studied set = Epic 35's `getStudiedSet`
  (`packages/shared-constants`), scope = 42's `PhaseScope`, signals = 32's `ActivityEvent`. `35` was
  added to the `Dependencies:` line 2026-12-16.
- **RAG-1 decision placement (recorded 2026-12-16).** FV14 is LOCKED (`feature-validation-2026.md:119,150`)
  and the research text says "decision point before epic-43"; the plan records the fire-vs-hold
  decision in 43's close artifact, which is measurable only once 34's outcome linkage and 32's capture
  exist — the plan's placement governs. The embeddings build stays in the satellite.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **Is conversation guest-visible?** Yes — demo quota **1 session ≤ 5 turns/day**, no longer hidden
  (P10/P16 re-framed, LOCKED) → `business-model.md:61,166`; quota table `epic-34.md:19-26`. The
  "hidden for guests" line at `feature-validation-2026.md:52` is pre-re-framing audit text; the
  business model wins.
- **What is the quota contract?** `IAIQuota` in `packages/shared-types`, owner 34, first story →
  `epic-34.md:16,28`. 43 imports it; tests inject the fake; no 43-local counter.
- **Which archetype and components?** `detail` (Focus, collapsed rail, fixed data-resilient shell +
  inner scroll, anchored composer, live region, one CTA = send) → `page-archetypes.md:55`; registry
  components only, no portal, no new dependency → ADR-013 §2-3.
- **Does A31 still gate the spec?** No — #11 is decided (extract `useFocusTrap`, no Radix), the hook
  exists (`apps/frontend/src/shared/hooks/useFocusTrap.ts`) and `Modal` is spine-react's → ADR-013;
  `uiux-fundamentals.md:42`.
- **Transport and envelope?** NestJS 11 `@Sse` (`@nestjs/common` ^11, `apps/backend/package.json`);
  the REST envelope `{ success, data }` (`docs/guides/conventions/backend.md:468`) does not apply to
  the stream — the event names/payloads are the BR's own (default in Owner-only).
- **Where does conversation memory live?** Redis short-TTL key `assistant:conv:<user>:<session>`, no
  `AssistantConversation` model (Boundary IN); the Redis client exists →
  `apps/backend/src/shared/infrastructure/redis/RedisClient.ts`. TTL value: Owner-only.
- **Which events does 43 emit?** 32's P6 union — `conversation_started`, `conversation_turn`,
  `topic_coverage`, `vocab_produced` — plus the T20 leg-1 sample capture → `epic-32.md:12,20`
  (clauses 3, 7).
- **RAG-1 / FV14?** Trigger locked: E.2 golden-set top-1 hit-rate **< 85 %** OR **≥ 30 %** of turns on
  the low-confidence/redirect path → `feature-validation-2026.md:119,150`; `feature-inventory.md:104`.
  Embeddings build = satellite only; the pgvector column is reserved and empty (`schema.prisma:448`).
- **Read-only tools and studied scope?** Tools are 42's `Retriever` reads under 42's `PhaseScope`
  (owner 42); the studied set is 35's `getStudiedSet` (`epic-35.md:113`) — imported, never redeclared
  (clause 4). No E.5 endpoint is called (deferred by A33).
- **Is there a Guardian rule for conversation text?** No — the Content-Guardian is 44's E.4 content
  lane; the CR-/PS- ids are curriculum and path-switcher rules (e.g. `epic-35.md:58`, `epic-37.md:63`).
  43's guardrails are the read-only tool boundary and the prompt-injection test (AC3).
- **What does "verification artifact recording the RAG-1/FV14 decision" contain?** Hit-rate and
  redirect-share from 34's outcome linkage + 32's capture, the threshold comparison, and the
  fire-vs-hold call with its date — all from closed instruments.

**Owner-only decisions:**

- **SSE event contract** (not in research/docs; no product stake — default stated so the planner need
  not ask) — recommended default: named events `token` (text delta), `done` (`turnId`, usage), `error`
  (`{ code, message }`); one stream per turn; reconnect via `Last-Event-ID`.
- **Conversation-memory TTL** — recommended default: expire at the end of the UTC day (+1 h grace),
  matching the daily quota roll so a new day starts a fresh session.

---

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
