---
purpose: "Story 31-4 — gate scoring orchestrator (M1, moved 29-3): aggregates the 20 per-drill POSTs over a gate attempt (drillIndex/totalDrills); sole server-side writer of toneGatePassed/toneGatePassedAt; guest toneGateToken cookie issuance-on-pass; guidance naming failing pairs; no fallback scoring path (503/504)"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 31-4: Gate Scoring Orchestrator (Moved 29-3, No Fallback)

**Status:** planned — M1

## Requirement

**As a** learner, **I want** my 20 tone-pair drills scored from my audio with guidance naming the pairs
I missed, **so that** the pass means something and I know what to review.

Moved from Epic 29 Story 29-3 (2026-12-16); this pack is the owning record. Extends
`apps/backend/src/modules/tone-gate/` over the 31-2 scoring seam.

### Acceptance criteria

- [ ] Aggregates the 20 per-drill POSTs over a gate attempt (`drillIndex` / `totalDrills` per owner)
      through the 31-2 scoring seam and compares the per-pair verdicts against
      `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS` (16; read from the constant, never inline).
- [ ] **Sole server-side writer of `toneGatePassed`/`toneGatePassedAt`** on `PhaseGate` (registered
      learner), server-side only, never from a client request body (AC6; DB assertion).
- [ ] **Guest token issuance-on-pass:** on a pass, issues the server-signed HttpOnly `toneGateToken`
      via `ToneGateTokenService` (`scope: "tone_gate"`, env, 24 h TTL); cookie set only on pass.
- [ ] Below threshold returns `retry with guidance` naming every failing tone pair (pair id + pair
      text + tone pattern); never a score-only failure.
- [ ] **No fallback scoring path:** scorer unavailable/errors → 503 `SCORER_UNAVAILABLE` / 504
      `SPEECH_API_LATENCY_EXCEEDED`, never a pass; test simulates scorer unavailability (Epic 29 AC2).
      No stub/mock production scorer, no client pass computation.
- [ ] Any endpoint used is declared in `ROUTE_PATTERNS` (`toneGateAttempts` from 31-2); no endpoint
      invented.

### Rules

- The 31-2 scoring seam must be green; M1 builds and tests against the fixture scorer (vendor wiring
  is M2/31-1). The guest attempt budget counter is 31's own (31-5); no Epic 34 dependency, no
  `IAIQuota`, `AICallLog` or breaker.
- A gate that measures nothing is worse than no gate — no optimistic pass.
- Failure path is guidance, not a dead end; threshold from `GATE_THRESHOLDS`.

## Verification

| Command                                                                   | Result  |
| ------------------------------------------------------------------------- | ------- |
| Pass-path DB assertion (field + timestamp + token cookie)                 | not run |
| Below-threshold guidance payload assertion (failing pair id/pair/pattern) | not run |
| Scorer-unavailable test → error, never pass                               | not run |
| `npm run typecheck; npm test --workspace=@mandarin/backend`               | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: waits on 31-2 (seam) and 31-5 (guest attempt counter); M1 fixture scorer (Q11 gates M2 only)
