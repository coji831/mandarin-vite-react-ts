---
purpose: "Epic 43 close gate 12 (backend audit): error format, guards, validation, Prisma safety and route truth for the assistant turn surface"
status: active
last-verified: 2026-12-21
type: implementation
---

# Backend audit, Epic 43 close (gate 12)

**Date:** 2026-12-21 · **Scope:** `apps/backend/src/modules/assistant` (nest controllers, turn service, memory store, turn quota, tools, activity). **Skill:** `.claude/skills/backend-audit/SKILL.md`.

## Checks

| #   | Check                   | Evidence                                                                                                                                                                                             | Result          |
| --- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 1   | Error message format    | Every controller message in `assistant-turns.controller.ts` and `assistant-nest.controller.ts` reads `Failed to {action} {resource}` (grep, 2026-12-21)                                              | Pass            |
| 2   | Architecture boundaries | Controllers call services only (`AssistantTurnService`); no repository import in the controllers                                                                                                     | Pass            |
| 3   | Input validation        | `parseStartTurnBody` and `parseTurnId` / `parseLastEventId` validate at the controller boundary; unknown body fields are refused                                                                     | Pass            |
| 4   | DI compliance           | `AssistantTurnsController` takes `AssistantTurnService` through `@Inject`; module wires providers in `assistant.module.ts`                                                                           | Pass            |
| 5   | Prisma safety           | `git diff 541ace91^..HEAD -- apps/backend/prisma` lists 0 files; epic 43 adds no model or migration (Redis only)                                                                                     | Pass            |
| 6   | Test coverage           | Guest and registered branches covered in `assistant-turns.controller.test.ts`, `AssistantTurnService.test.ts`, `turn-quota.test.ts`, `turn-quota.integration.test.ts`, `conversation-memory.test.ts` | Pass            |
| 7   | API contract            | `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` lines 92-95 carry `assistantExplain`, `assistantFeedback`, `assistantTurns` and `assistantTurnEvents`, matching the controller paths    | Pass            |
| 8   | Auth intentionality     | `POST /v1/assistant/turns` and `POST /v1/assistant/explain`: `OptionalAuthGuard`, guest branch exercised by tests. `POST /v1/assistant/feedback`: `RequireAuthGuard`, by design                      | Pass, see F1    |
| 9   | API-contract doc truth  | `docs/architecture.md` module and route lines corrected in the close commit (see the close record)                                                                                                   | Pass after edit |

## Findings

| #   | Surface                                                                                     | Finding                                                                                                                               | Severity             | Disposition                                                                                        |
| --- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------- |
| F1  | `GET /v1/assistant/turns/:turnId/events` (`@Sse`)                                           | No guard. The turn UUID is the capability: a stream is readable by anyone holding the id. Malformed ids are refused by `parseTurnId`. | MEDIUM               | Accepted by design, recorded as disclosure (b) in the close record. Owner decision, not fixed here |
| F2  | `FakeAssistantModelAdapter` (`apps/backend/src/modules/assistant/nest/assistant.module.ts`) | Production wiring uses the fake, so `/learn/assistant` replies a fixed skeleton string                                                | LOW (product gap)    | Disclosure (a). The real model is owned by a later epic                                            |
| F3  | `AssistantTurnServiceOptions`                                                               | Kept in the service file; moving it into `types/` would make types import services                                                    | LOW (structure note) | Recorded decision (c)                                                                              |

**Summary:** 0 HIGH, 1 MEDIUM (accepted by design), 2 LOW (disclosed). Gate 12: **PASS**, with F1 owner-accepted.
