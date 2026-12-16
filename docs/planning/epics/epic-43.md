---
purpose: "Assistant Conversation (Text SSE)"
status: ratified
last-verified: 2026-12-16
type: planning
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

**Dependencies:** needs 42 (Retriever reuse), 34 (outcome linkage and quota) and 32 (conversation-sample capture). Lands on NestJS. **Blocks:** 44; 48 is the release gate.

**Close criteria:** BR/impl + Storybook-first chat UI; Tier 1 + Tier 2; verification artifact recording the **RAG-1/FV14 decision** (explicitly an AC — cannot close without it).

## Amendments in force (BR)

- **A31 — gate the spec on the #11 decision** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  before the conversation panel is specced, record the composition/portals decision (extract
  `useFocusTrap` vs adopt Radix). The panel is the first compositional Focus surface and cannot be
  specced against a pattern that does not exist. Applied at BR time; the amendment wins where it
  conflicts with the body.

---

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
