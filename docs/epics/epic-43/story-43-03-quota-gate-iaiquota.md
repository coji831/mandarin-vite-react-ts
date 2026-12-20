---
purpose: "Story 43-03 — Quota gate through IAIQuota: guest 1 session / 5 turns per day, integration test on the AICallLog-backed counter, no local counter"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-03: Quota gate via IAIQuota

**Status:** planned

## Requirement

**As a** product owner, **I want** guest conversation capped at one session of at most five turns a day, enforced on the server, **so that** the demo stays inside its budget.

The cap is Epic 34's `IAIQuota` contract on the shared `AICallLog`-backed counter. This story adds no counter of its own.

### Acceptance criteria

- [ ] Each turn calls `IAIQuota.consume` before the model call, and the quota is consumed once per `turnId`; verify with an integration test.
- [ ] A guest's second distinct session is refused, and a sixth turn in one day is refused, with `conversation_quota_exhausted`; verify with an integration test on the `AICallLog`-backed counter.
- [ ] Registered users are checked against Epic 34's per-user daily budget; verify with a test.
- [ ] No Epic 43-local counter exists; grep for a local cap returns nothing.

### Rules

- Premise (2026-12-21): `apps/backend/src/modules/ai/services/quota.service.ts` already implements the conversation rule (first `sessionId` recorded, lines 375-501). Confirm the consume call passes `sessionId` before merging.

## Verification

| Command                                    | Result                                   |
| ------------------------------------------ | ---------------------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)      | not run — planned                        |

## Status

- Commits: none yet.
- Not done / limitations: all. Depends on 43-01.
