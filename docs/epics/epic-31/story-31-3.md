---
purpose: "Story 31-3 — scoring POST idempotency (M1): ToneGateAttempt result-only store keyed by Idempotency-Key — same key returns stored result with no second scoring call and no second quota charge (own counter) (F-08)"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 31-3: Scoring POST Idempotency

**Status:** planned — M1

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
- [ ] Quota charge-once is 31's own — the guest attempt counter counts scored `ToneGateAttempt` rows
      only, so a replay never adds a scored attempt or a second quota charge; the `ToneGateAttempt`
      store is result-only (never audio), keyed by a unique idempotency key, and bounded.

### Rules

- **No Epic 34 dependency:** charge-once is 31's own `ToneGateAttempt` store — no `IAIQuota`,
  `AICallLog` or breaker.
- **M1 fixture scorer:** idempotency is built and tested against the scoring seam contract (31-2)
  with the fixture scorer; vendor wiring is M2 (31-1).
- Endpoint already declared by 31-2 (`toneGateAttempts`); no new route.

## Verification

| Command                                                               | Result  |
| --------------------------------------------------------------------- | ------- |
| Replay test: same key → stored result, 1 scoring call, 1 quota charge | not run |
| Concurrent-duplicate test; missing-key rejection test                 | not run |
| `npm run typecheck; npm test --workspace=@mandarin/backend`           | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: `ToneGateAttempt` store lands with this story; vendor wiring is M2 (31-1)
