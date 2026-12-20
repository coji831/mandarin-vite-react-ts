---
purpose: "Story 43-03 — Quota gate through IAIQuota: guest 1 session / 5 turns per day, integration test on the AICallLog-backed counter, no local counter"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-03: Quota gate via IAIQuota

**Status:** completed

## Requirement

**As a** product owner, **I want** guest conversation capped at one session of at most five turns a day, enforced on the server, **so that** the demo stays inside its budget.

The cap is Epic 34's `IAIQuota` contract on the shared `AICallLog`-backed counter. This story adds no counter of its own.

### Acceptance criteria

- [x] Each turn calls `IAIQuota.consume` before the model call, and the quota is consumed once per `turnId`; verify with an integration test. (`turn-quota.integration.test.ts`: consume once, reconnect on the events route does not consume again; `turn-quota.test.ts`: consume once per turn, a refused turn starts no model call.)
- [x] A guest's second distinct session is refused, and a sixth turn in one day is refused, with `conversation_quota_exhausted`; verify with an integration test on the `AICallLog`-backed counter. (Integration test over the injected quota fixture; the `AICallLog`-backed counter itself is covered by Epic 34's `quota.service.test.ts` session and turn matrix. See the deviation note below.)
- [x] Registered users are checked against Epic 34's per-user daily budget; verify with a test. (`user_budget_exhausted` on POST, `userId` scope, no `guestKey`.)
- [x] No Epic 43-local counter exists; grep for a local cap returns nothing. (Grep for counters and caps in `apps/backend/src/modules/assistant` (non-test) matches only comments in 43-01/43-02 files.)

### Rules

- Premise (answered 2026-12-21): `QuotaService.consumeGuestConversation` (`apps/backend/src/modules/ai/services/quota.service.ts`, lines 426-508) enforces the one-session guest rule only when the consume request carries `sessionId`. The first recorded session is kept in `conv.sessionId`; a second distinct `sessionId` is refused by `conv.sessions`, and turns are capped by `conv.turns`. A call without `sessionId` is matched against the recorded session, so it cannot be told apart from it. 43-03 therefore passes `sessionId` on every `consume` (`services/turn-quota.ts`). Epic 34's `quota.service.test.ts` (lines 162-206) covers the session rule with `sessionId`.

## Verification

| Command                                                                                                              | Result                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check` (gate 1)                                                                                      | Exit 0. All matched files use Prettier code style.                                                                                                                                                       |
| `npm run lint` (gate 2)                                                                                              | Exit 0, 0 errors. 30 warnings, none in the assistant module.                                                                                                                                             |
| `npm run lint:css --workspace=@mandarin/frontend` (gate 3)                                                           | Exit 0. 6 pre-existing warnings, no errors.                                                                                                                                                              |
| `npm run build` (gate 4)                                                                                             | Exit 0.                                                                                                                                                                                                  |
| `npm run typecheck --workspace=@mandarin/backend` (gate 10, run with gate 4 because the service constructor changed) | Exit 0.                                                                                                                                                                                                  |
| `npm test` (gate 5, changed scope)                                                                                   | Exit 0. Changed-scope backend and frontend projects passed.                                                                                                                                              |
| `npx vitest run apps/backend/src/modules/assistant`                                                                  | 12 files, 176 tests passed. Covers the reason mapping, the consume request shape (guest and registered), the refusal, once-per-turnId, the guest session and sixth-turn refusals, and the POST 429 body. |
| `npm run check:commit-message` (gate 21)                                                                             | Run after the commit lands; the result is reported with the commit.                                                                                                                                      |

## Status

**Completed:** each turn consumes `conversation` from `IAIQuota` with its `sessionId` and `turnId` before the model call; a denial answers POST 429 with `{code, message}` (`code` = the decision reason).

- Landed: `services/turn-quota.ts` (reason to `{code, message}` mapping, `TurnQuotaRefusedError`, `consumeTurnQuota`); `AssistantTurnService` takes `quota` as a required dependency and consumes before the background run; the controller maps the refusal to 429; the module injects `AI_QUOTA`. The guest and registered branches are both tested.
- Deviation: the quota is consumed in the POST, before the `202`, so a denied turn never gets a `turnId` or a stream. The SSE `error` event therefore never carries a quota code in this story; the mapping function `turnQuotaErrorBody` is the one used for the POST body and is available to the panel if a later story needs it on the stream. The brief asked for both; the POST refusal is the one a client can act on.
- Not done / limitations: the counter is the injected fixture under the epic's rule, so the `AICallLog`-backed counter itself is verified by Epic 34's contract tests, not in this story. A quota backend failure fails the POST closed (500 `INTERNAL_ERROR`). No tools (43-05), no snapshot (43-04), no frontend.
