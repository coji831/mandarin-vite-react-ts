---
purpose: "Story 31-5 — guest attempt budget (moved 29-5): at most 3 scored attempts inside the 3+3 daily quota; 4th attempt makes no scoring call and offers guest 4th-attempt self-check guidance only; resume after quota reset"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 31-5: Guest Attempt Budget (Moved 29-5, 3 Scored, 4th → Guest Self-Check Guidance)

**Status:** planned

## Requirement

**As a** guest, **I want** the gate to succeed inside the daily demo quota or convert to a self-check
guidance path instead of trapping me, **so that** I can still open the track queues without unbounded
scoring cost.

Moved from Epic 29 Story 29-5 (2026-12-16); premise-corrected 2026-12-16 (S-08/F-14): the 4th attempt
is guidance only.

### Acceptance criteria

- [ ] A guest gets at most **3 scored gate attempts** inside the 3+3 daily quota; the third is the
      worst-case scored attempt.
- [ ] A **4th attempt** within the same budget window makes **0 scoring calls** and offers the
      guest 4th-attempt self-check guidance path (review the tone pairs; rendered by the gate as its
      step-4 `Empty` with the server's next step) — **never sets `toneGatePassed`, issues no token,
      opens no queue** (response + vendor-call-count assertion).
- [ ] Scored attempts resume after the daily quota resets; the guest may retake the scored gate after
      the reset — the self-check never closes the route permanently (F-14).
- [ ] Registered learners below threshold keep `retry with guidance` naming failing pairs (not the
      guest fallback path).
- [ ] Consumes Epic 34's quota contract (`IAIQuota`/counters/`AICallLog`); adds **no** quota model,
      counter, `AICallLog` or circuit breaker. Constant names from 34's API recorded before
      implementation.
- [ ] Any endpoint used is declared in `ROUTE_PATTERNS`; no endpoint invented.

### Rules

- **Epic 34 dependency:** quota accounting is Epic 34's; this story owns the 3-attempt cap semantics
  within 3+3 and the 4th-attempt outcome.
- **Q11 gate (31-1)** and 31-4 orchestrator required for the scored path.
- Guests can pass and are never trapped by quota; the 4th attempt performs zero scoring calls.
- **Guest 4th-attempt self-check guidance** (0 scoring calls; never a pass, token or queue) is
  distinct from the UI-FIX-07 504 latency retry fallback (`PitchRecorder` `error` + Retry
  re-submitting the same take with the same idempotency key).

## Verification

| Command                                                                 | Result  |
| ----------------------------------------------------------------------- | ------- |
| Worst-case scored attempt = 3 inside 3+3                                | not run |
| 4th attempt → guest self-check guidance, 0 scoring calls, no pass/token | not run |
| Resume after quota reset; registered below threshold keeps guidance     | not run |
| `npm run typecheck; npm test --workspace=@mandarin/backend`             | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: blocked on Epic 34 (quota), 31-1, 31-4
