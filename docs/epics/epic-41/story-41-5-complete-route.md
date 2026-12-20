---
purpose: "Story 41-5 — Bridge item complete route and BRIDGE_TIER_LOCKED lock (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-5: Complete route and tier lock

**Status:** planned

## Requirement

**As a** learner, **I want** a locked writing item to refuse completion until its recognition passes, **so that** the lock is enforced, not only displayed.

### Acceptance criteria

- [ ] `POST /v1/bridge/items/{bridge_item_id}/complete` is added to `ROUTE_PATTERNS` as `bridgeItemComplete`.
- [ ] AC8: a request for a Tier 2 item whose `unlock_status` is `locked_pending_recognition` returns 409 with error `BRIDGE_TIER_LOCKED` (API contract test).
- [ ] An unlocked item completes and its `unlock_status` becomes `completed`.

### Rules

- The lock clears when the item's `digital_recognition` row has `studyCount > 0` (README decision).
- The error code is exactly `BRIDGE_TIER_LOCKED` (F-08).

## Verification

| Command                                              | Result |
| ---------------------------------------------------- | ------ |
| `npx vitest run` on the contract test (apps/backend) | —      |

## Status

- Commits: none yet.
- Not done / limitations: none planned.
