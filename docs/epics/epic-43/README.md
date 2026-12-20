---
purpose: "Epic 43 pack — Assistant Conversation (Text SSE): SSE turn stream, Redis short-TTL conversation memory, guest demo quota through IAIQuota, read-only Retriever tools, conversation panel (spine gap), RAG-1/FV14 verification artifact"
status: completed
last-verified: 2026-12-21
type: planning
---

# Epic 43: Assistant Conversation (Text SSE)

**Status:** completed (all five ACs ticked; disclosures (a)-(e) recorded below)

Binding text: [`docs/planning/epics/epic-43.md`](../../planning/epics/epic-43.md) (wins on conflict). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md). Readiness: `npm run epic:ready -- 43` reports READY (dependencies 32, 34, 35, 42 all completed, 2026-12-21).

## Goal

Ship the streaming conversation surface for a learner: a text chat turn streams tokens over SSE, session memory lives in Redis for a short TTL, guests are capped at 1 session of at most 5 turns per day through Epic 34's `IAIQuota`, tools are read-only over `Retriever`, and the RAG-1/FV14 fire-vs-hold decision is recorded before close. Epic 44 and the release gate (48) depend on this surface.

## Scope

**In:**

- SSE conversation on NestJS 11 (`@Sse`), one stream per turn, reconnect-safe through `Last-Event-ID`.
- Conversation memory in Redis under `assistant:conv:<ownerKey>:<sessionId>`, TTL to the next UTC midnight plus 3600 s. No `AssistantConversation` Prisma model in v1.
- Guest and registered quota through `IAIQuota` (Epic 34). Guest cap: 1 session, at most 5 turns per day. Registered users stay within Epic 34's per-user daily budget. No Epic 43-local counter.
- Read-only tools that reuse the `Retriever` interface from Epic 42 under `PhaseScope`. No write surface is exposed to the model.
- Learner-context snapshot (AS12/C15) assembled in-process from Epic 35's `getStudiedSet`, Epic 42's `PhaseScope`, and Epic 32's `ActivityEvent` signals.
- Per-turn token budget of about 1024.
- Conversation panel (`detail` archetype, Focus) with streaming turns and the guest turn counter. Storybook-first, components only, no page story.
- RAG-1 instrumentation and the FV14 decision, recorded in a verification artifact (story 43-10).

**Out:**

- Voice, video and avatar: not v1.
- Autonomous agent: satellite `agents-pinyinpal`.
- RAG embeddings build: satellite. The decision to build is made at RAG-1 (this epic); the build happens there if the gate fires. The pgvector column stays reserved and empty.
- E.5 routes (`GET /v1/review/due`, `GET /v1/progress`, `GET /v1/recommendations/weak`): deferred to Epic 44 by A33. This epic calls none of them.

**Edge cases (named for the stories that own them):**

- Guest quota exhausted mid-session: the turn is refused with `conversation_quota_exhausted`; the panel shows the quota notice, not a silent failure (43-03, 43-08).
- New session: empty transcript state (43-02, 43-08).
- Cold-start learner with an empty studied set: the snapshot is valid and empty, the answer does not invent progress (43-04).
- Zero retrieval hits: the low-confidence path; the answer is marked as low confidence and counted for RAG-1 (43-05, 43-10).
- Model failure after partial tokens: the stream sends `error` after the tokens already sent; the partial text is kept on screen (43-01, 43-08).
- Retriever failure: the turn answers with no retrieved context and says so (43-05).
- Loading and time-to-first-token: a spinner with text until the first `token` event (43-08).
- No duplicate send while a turn is pending: the composer and send button are disabled until `done` or `error` (43-08).
- Offline: the banner shows, the client reconnects with `Last-Event-ID`, and the quota is consumed once per `turnId` (43-03, 43-07).

**Decisions (owner delegated; these are final for the plan, 2026-12-21):**

- _D1_ SSE contract: named events `token` `{turnId, text}`, `done` `{turnId, usage}`, `error` `{code, message}`. One stream per turn.
- _D2_ Routes: `POST /v1/assistant/turns` with body `{sessionId, message}` returns `202 {turnId}`. `GET /v1/assistant/turns/:turnId/events` is the SSE stream and honours `Last-Event-ID`.
- _D3_ Replay buffer: Redis list `assistant:turn:<turnId>:events`, TTL 300 s.
- _D4_ Error envelope is `{code, message}`, not the REST `{success, data}` envelope. The stream is outside the REST envelope rule in `docs/guides/conventions/backend.md`.
- _D5_ Memory key `assistant:conv:<ownerKey>:<sessionId>`, where `ownerKey` is `u:<userId>` or `g:<guestKey>`. TTL is seconds to the next UTC midnight plus 3600.
- _D6_ Design is the `detail` archetype (Focus). The guest turn counter is a top-bar peek chip, not a composer element. The offline banner is an `Alert` with tone `warn`, not a `Toast`.
- _D7_ Spine gap (Transcript, turn bubble, streaming caret, streaming live region are not in spine). Resolved at build: the owner said "implement our component first, then log a ticket". Local stand-ins were built in `apps/frontend/src/features/assistant/components/`, and the spine request is https://github.com/coji831/spine/issues/1 (open at close). 43-08 and 43-09 completed on the stand-ins. 43-07 was never blocked (`sseClient` is not a spine component).
- _Close decisions (2026-12-21)_: the owner said "use the recommendation" for the owner-only decisions, so the SSE contract (D1) and the memory TTL default (D5) are as drafted. The RAG-1 call (FV14) is the recommendation in `verification-artifact-43-10.md`; the owner may override it.
- _Close disclosures (recorded exactly)_:
  - (a) The production model adapter is `FakeAssistantModelAdapter` (`apps/backend/src/modules/assistant/nest/assistant.module.ts`), so the live `/learn/assistant` replies a fixed skeleton string. The real model is owned by a later epic.
  - (b) `GET /v1/assistant/turns/:turnId/events` has no guard. The turn UUID is the capability, accepted by design.
  - (c) `AssistantTurnServiceOptions` stays in the service file, because moving it into `types/` would make types import services. A noted decision.
  - (d) The guest turn counter is a spine `Chip` in the page header, not the top-bar peek, because the top bar exposes no page-content slot. `PageGrid` is not used on the page, because its rendered `role=list` conflicts with a chat region. Intentional; the `/learn/assistant` page-inventory entry is `conforms`.
  - (e) No production RAG-1 outcome data exists. The FIRE call rests on the seed golden set (top-1 83.3 %, low-confidence 42.5 %) and is a recommendation the owner may override.

**Open questions (recorded, not blocking the plan):**

1. Does `IAIQuota` enforce the distinct-session guest cap, or does 43 pass `sessionId`? Premise checked 2026-12-21: `apps/backend/src/modules/ai/services/quota.service.ts` already implements the conversation rule (lines 375-501): the first `sessionId` is recorded in the `conv.sessionId` hash field and a second session is refused. 43 passes `sessionId` on `AIQuotaConsumeRequest`. Re-confirm in 43-03 before it lands.
2. T20 conversation-sample store beyond the tags is unconfirmed (`docs/planning/epics/epic-32.md:80`). Affects 43-06 and 43-10.
3. `ExplainOutcomeRecorder` (`apps/backend/src/modules/assistant/types/explain.ts:57`) is implemented by `AICallLogWriter`, which swallows its own write failures. Outcome writes are therefore best-effort. Affects the 43-10 linkage; conversation turns do not yet write outcome columns.

## Seam contracts

**Owns (this epic defines them; no other epic redeclares them):**

- SSE event contract — `token {turnId, text}`, `done {turnId, usage}`, `error {code, message}` — consumed by `sseClient` (43-07) and the panel (43-08).
- Turn route — `POST /v1/assistant/turns` `{sessionId, message}` → `202 {turnId}` — consumed by the frontend client (43-07).
- Stream route — `GET /v1/assistant/turns/:turnId/events` (SSE, `Last-Event-ID`) — consumed by `sseClient` (43-07). To be added to `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` by 43-01; not present in the tree today.
- Redis keys — `assistant:turn:<turnId>:events` (TTL 300 s) and `assistant:conv:<ownerKey>:<sessionId>` (TTL to next UTC midnight plus 3600 s) — owned by 43-01 and 43-02.

**Imports (owned by other epics; tests inject the fake or fixture):**

- `IAIQuota` and `AICallLog` — Epic 34, `packages/shared-types/src/index.ts` (`IAIQuota` at line 640), `apps/backend/prisma/schema.prisma`.
- `Retriever` and `PhaseScope` — Epic 42, `apps/backend/src/modules/retrieval`.
- `getStudiedSet` — Epic 35, `packages/shared-constants/src/mastery.js`.
- `ActivityEvent` and the P6 conversation events (`conversation_started`, `conversation_turn`, `topic_coverage`, `vocab_produced`) plus T20 sample capture — Epic 32.
- Redis client — `apps/backend/src/shared/infrastructure/redis/RedisClient.ts`.
- `useFocusTrap` — `apps/frontend/src/shared/hooks/useFocusTrap.ts` (decision ADR-013, `docs/guides/adr/composition-portals-focus.md`; A31 is resolved and gates nothing).

## Stories

| #     | Story                                                                              | Status    | Commit   |
| ----- | ---------------------------------------------------------------------------------- | --------- | -------- |
| 43-01 | SSE transport skeleton (AC1)                                                       | completed | 18afb841 |
| 43-02 | Redis conversation memory (AC1)                                                    | completed | 7e34ac69 |
| 43-03 | Quota gate via IAIQuota, guest 1 session / 5 turns (AC2)                           | completed | 3edd84fe |
| 43-04 | Learner-context snapshot via getStudiedSet, PhaseScope, signals (AC3 precondition) | completed | 758c2a77 |
| 43-05 | Read-only tool boundary over Retriever + prompt-injection test (AC3)               | completed | c30d7240 |
| 43-06 | Activity events (four P6 events) + T20 sample capture (IN boundary)                | completed | e6d1969d |
| 43-07 | Frontend sseClient, reconnect-safe, Last-Event-ID (AC1 FE)                         | completed | 360ffe94 |
| 43-08 | Chat panel UI, detail archetype, Storybook-first (AC4)                             | completed | 688e799f |
| 43-09 | E2E for the panel (AC4)                                                            | completed | b0d998d0 |
| 43-10 | RAG-1/FV14 verification artifact (AC5)                                             | completed | 0b7d4457 |

All ten stories are `completed`. 43-08 and 43-09 were built on local stand-ins for the spine gap (decision D7); the spine request is https://github.com/coji831/spine/issues/1.

Story docs: `story-43-NN-<short>.md` beside this README.

## Acceptance criteria

Mirrors the binding AC in `docs/planning/epics/epic-43.md`. Ticked where delivered and verified at close.

- [x] 1. BE: SSE streams tokens; session memory TTL'd in Redis; reconnect-safe client (`sseClient.ts`). Verify: 43-01, 43-02, 43-07 tests, including a `Last-Event-ID` reconnect test.
- [x] 2. BE: guests capped at 1 session ≤ 5 turns/day through Epic 34's `IAIQuota` contract (server-enforced, integration test on the shared `AICallLog`-backed counter, no Epic 43-local cap); registered users within 34's per-user daily budget. Verify: 43-03 integration test. Met by story 43-03's quota-gate integration tests (`apps/backend/src/modules/assistant/nest/__tests__/turn-quota.integration.test.ts`, with unit coverage in `services/__tests__/turn-quota.test.ts`).
- [x] 3. BE: read-only tools call only `Retriever`-based reads; no write surface exposed to the model (prompt-injection test). Verify: 43-05 prompt-injection test.
- [x] 4. FE: conversation panel renders streaming turns + guest turn counter; story/e2e. Verify: 43-08 story and 43-09 e2e. Both run on local stand-ins for the four spine gaps (decision D7); the spine request is https://github.com/coji831/spine/issues/1.
- [x] 5. BE: RAG-1 trigger computed from outcome linkage + conversation capture; fire-vs-hold recorded (FV14) in the close artifact. Verify: 43-10 verification artifact (`verification-artifact-43-10.md`, FIRE, 2026-12-21). Caveat recorded in that artifact: the basis is the seed golden set, and conversation turns do not yet write outcome columns (open question 3).

## Deferrals

- E.5 routes (`GET /v1/review/due`, `GET /v1/progress`, `GET /v1/recommendations/weak`) -> epic 44 (deferred by A33; 44 is the receiving epic, `docs/planning/epics-25-49.md`).
- RAG embeddings build -> satellite (named in the epic only as "satellite"; the build is decided at RAG-1 and happens there if the gate fires).
- Voice, video and avatar -> not v1.
- Autonomous agent -> satellite `agents-pinyinpal`.
- Transcript, turn bubble, streaming caret and streaming live region in spine -> spine issue https://github.com/coji831/spine/issues/1 (open at close). Local stand-ins in `apps/frontend/src/features/assistant/components/` are used until spine ships them; the swap is a later change, not an epic 43 deferral of delivered behaviour.
- Real model adapter (`FakeAssistantModelAdapter` in production wiring) -> a later epic that owns the model.
- Conversation outcome linkage (`AICallLog` outcome columns for conversation turns, open question 3) -> open; no epic is named for it in the plan, and it is needed before a production RAG-1 rate can be measured.

## Verification (at close)

Run 2026-12-21 on branch `epic-43-assistant-conversation`, after the ten story commits. Raw output in `logs/close43-*.log`.

| Gate | Command                                                                                                                                                      | Result                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| 6    | `npm run test:full`                                                                                                                                          | pass: 263 files / 2759 tests and 263 files / 2060 tests, 0 failures          |
| 7    | `npm run test-storybook --workspace=@mandarin/frontend`; `npm run check:registry-stories`; `npm run check:module-boundaries`; `npm run check:page-inventory` | pass, all rc 0                                                               |
| 8    | `npm run design:lint`                                                                                                                                        | pass, rc 0                                                                   |
| 10   | `npm run typecheck --workspace=@mandarin/backend`                                                                                                            | pass, rc 0                                                                   |
| 11   | frontend audit, `docs/epics/epic-43/frontend-audit-43-close.md`; `npm run design-audit:foundation`                                                           | PASS: 0 HIGH, 0 foundation findings; 1 MEDIUM accepted (spine gap stand-ins) |
| 12   | backend audit, `docs/epics/epic-43/backend-audit-43-close.md`                                                                                                | PASS: 0 HIGH; 1 MEDIUM owner-accepted (events route unguarded, disclosure b) |
| 13   | `npm run check:system-map`; `npm run check:doc-links`                                                                                                        | pass, rc 0 (map regenerated in the close commit)                             |
| 14   | `npm run check:design-parity`                                                                                                                                | pass, rc 0                                                                   |
| 15   | `npm run check:spine-parity`                                                                                                                                 | pass, rc 0                                                                   |
| 16   | `npm run check:class-catalog`                                                                                                                                | pass, rc 0                                                                   |
| 17   | `npm run check:load`                                                                                                                                         | pass, rc 0                                                                   |
| 18   | `npm run check:solar-parity`                                                                                                                                 | pass, rc 0                                                                   |
| 19   | `npm run validate:radical-content`; `npm run validate:grammar-content`; `npm run validate:chengyu-content`                                                   | pass, rc 0                                                                   |
| 20   | `npm run check:closure`                                                                                                                                      | pass, rc 0                                                                   |

Gate 9 is parked (see `quality-gates`). Gate 21 (`npm run check:commit-message`) runs on the close commit and is reported with the close.

No known-failures entry applied: no Tier 2 gate was red.

**Epic close check** (`npm run epic:close -- --check`): before this commit it reported 7 findings, all against closed epics 37-42 (owner-ack and gate-row debt recorded in those epics). Epic 43 contributed none. The check is re-run after this commit (see the final report).

**Surface table** (each surface opened and checked in this run):

| Surface                   | Outcome                                                                                                                                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`    | Updated: the `modules/assistant/` line now names the Epic 43 turn routes, the Redis-only memory and the fake model adapter. Date bumped. Module count 27 re-measured against `apps/backend/src/modules/`. |
| `README.md`               | Verified current: no assistant or SSE claim to correct.                                                                                                                                                   |
| `apps/backend/README.md`  | Verified current for its claims. Assistant routes (Epic 42 and 43) are not in its endpoint table; a pre-existing gap, not edited here (see open items).                                                   |
| `apps/frontend/README.md` | Verified current for its claims. The assistant panel is not described there; pre-existing gap, not edited here.                                                                                           |
| `docs/knowledge-base/`    | No epic 43 practice extracted in this close; nothing to correct.                                                                                                                                          |
| `docs/guides/`            | No guide names the epic 43 routes or the `assistant:conv` key; nothing to correct.                                                                                                                        |
| `docs/coverage.md`        | Pre-existing lines 32, 118, 262, 288 mark `assistant` undocumented; not regenerated here (see open items).                                                                                                |
| `docs/README.md`          | Generated. Its map row for Epic 43 is regenerated from the epic file's front matter in the close commit.                                                                                                  |
| Epic and story docs       | This README updated. Story docs unchanged: all ten already `completed`.                                                                                                                                   |
| `.claude/rules/`          | No rule changed in epic 43 (`git diff --stat main -- .claude/rules` is empty).                                                                                                                            |

**Truth-check** (against the code, 2026-12-21):

- Endpoints: `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` lines 92-95 carry `assistantExplain`, `assistantFeedback`, `assistantTurns` and `assistantTurnEvents` (`/v1/assistant/turns/${turnId}/events`). The controllers declare `POST turns`, `@Sse turns/:turnId/events`, `POST explain` and `POST feedback` under `v1/assistant`.
- Names: `apps/backend/src/modules/assistant/` and `apps/frontend/src/features/assistant/` exist. Backend modules counted 27 and frontend features counted 24 from the directory listings.
- Data source: session memory is Redis (`ConversationMemoryStore`, with an in-memory fallback). Quota is `IAIQuota`. No Prisma model or migration was added by epic 43 (`git diff ... -- apps/backend/prisma` is empty).
- Links: `npm run check:doc-links` rc 0.
- Dates: `last-verified` and `Last Updated` bumped to 2026-12-21 in the changed docs.

## Design note (UI epics only)

Source: uiux-designer note (2026-12-21). Archetype `detail` (Focus): collapsed rail, fixed data-resilient shell with inner scroll, anchored composer, live region, one primary CTA (send). Registry components only; no portal; no new dependency (ADR-013 §2-3).

| Component                      | Resolves to                                                 | States                                                                    |
| ------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| Transcript                     | **Spine gap** (not in `@coji831/spine-react`)               | default, loading, empty, streaming, error                                 |
| Turn bubble (user / assistant) | **Spine gap**                                               | default, streaming, error                                                 |
| Streaming caret                | **Spine gap** (static under reduced motion)                 | default                                                                   |
| Composer                       | `Textarea` + `Button` primary (`@coji831/spine-react`)      | default, hover, focus-visible, active, disabled (while a turn is pending) |
| Send button                    | `Button` with `loading` (`@coji831/spine-react`)            | default, hover, focus-visible, active, disabled, loading                  |
| Guest turn counter             | `Chip` in top-bar peek (`@coji831/spine-react`)             | default, focus-visible                                                    |
| Quota notice                   | `Alert` tone info/warn with action (`@coji831/spine-react`) | default, focus-visible (action)                                           |
| Inline error with retry        | `Alert` tone error with action (`@coji831/spine-react`)     | error, focus-visible (retry)                                              |
| Empty (new session)            | `Empty` (`@coji831/spine-react`)                            | empty                                                                     |
| Loading (time to first token)  | `Spinner` with text (`@coji831/spine-react`)                | loading                                                                   |
| Offline banner                 | `Alert` tone warn (`@coji831/spine-react`), not `Toast`     | offline                                                                   |
| Streaming live region          | **Spine gap**                                               | streaming, done                                                           |

The `@coji831/spine-react` names were checked against the frontend imports (`apps/frontend/src`) on 2026-12-21: `Alert`, `Button`, `Chip`, `Empty`, `Spinner`, `Textarea` are already imported from it; the transcript, bubble, caret and live region are not.

**Spine gap (decision D7):** Transcript, turn bubble, streaming caret and the streaming live region are not in spine. The spine request is https://github.com/coji831/spine/issues/1 (open at close). Until spine ships them, the components are local stand-ins in `apps/frontend/src/features/assistant/components/`, and the swap to spine exports is a later change. Stories 43-08 and 43-09 completed on the stand-ins.

**Accessibility points:**

- Token text is not announced per token. The transcript carries `aria-busy` while streaming.
- The completed assistant turn is announced once on `done`, through a polite live region.
- Reduced motion: the streaming caret is static and uses `duration.instant`.
- Autoscroll only while the reader is at the bottom; otherwise show a jump-to-latest control.
- Focus moves to the composer when the panel opens. Focus-visible on every control.
- The send button is icon-only where it has no text and carries an `aria-label`.
- AA contrast for all states. Errors are text, not colour alone.
- Reflow at 320 px with no horizontal scroll.
- Retry is keyboard reachable.
