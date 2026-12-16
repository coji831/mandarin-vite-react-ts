---
purpose: "Story 31-3 — scoring POST idempotency: same key returns stored result with no second scoring call and no second quota charge (F-08)"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 31-3: Scoring POST Idempotency

**Status:** planned

## Requirement

**As a** learner, **I want** a retried scoring request to return the first result, **so that** a
network retry never triggers a second vendor call or a second quota charge (F-08).

### Acceptance criteria

- [ ] The scoring POST requires an idempotency key; a replay with the same key returns the stored
      result with **no second scoring call** and **no second quota charge** (call-count and
      quota-charge assertions).
- [ ] Concurrent duplicate requests with the same key do not produce two scoring calls (single-flight
      or equivalent); verified by test.
- [ ] A missing idempotency key is rejected before any scoring call (400, no vendor call, no quota
      charge).
- [ ] Only the score result is stored against the key — never audio (F-02); storage is bounded and
      non-audio.
- [ ] Quota charge-once is delegated to Epic 34's `IAIQuota` contract; this story adds no counter,
      `AICallLog` model or breaker.

### Rules

- **Epic 34 dependency:** charge-once semantics come from Epic 34's quota API (absent in code today);
  constant names recorded before implementation.
- **Q11 gate (31-1):** the vendor-backed path is gated; idempotency behavior can be built and tested
  against the scoring seam contract (31-2).
- Endpoint already declared by 31-2 (`toneGateAttempts`); no new route.

## Verification

| Command                                                               | Result  |
| --------------------------------------------------------------------- | ------- |
| Replay test: same key → stored result, 1 scoring call, 1 quota charge | not run |
| Concurrent-duplicate test; missing-key rejection test                 | not run |
| `npm run typecheck; npm test --workspace=@mandarin/backend`           | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: quota charge-once waits on Epic 34's `IAIQuota`; vendor call on 31-1
