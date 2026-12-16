---
purpose: "Story 31-4 — gate scoring orchestrator (moved 29-3): sole server-side writer of toneGatePassed/toneGatePassedAt, guest token issuance-on-pass, guidance naming failing pairs, no fallback scoring path"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 31-4: Gate Scoring Orchestrator (Moved 29-3, No Fallback)

**Status:** planned

## Requirement

**As a** learner, **I want** my 20 tone-pair drills scored from my audio with guidance naming the pairs
I missed, **so that** the pass means something and I know what to review.

Moved from Epic 29 Story 29-3 (2026-12-16); this pack is the owning record. Extends
`apps/backend/src/modules/tone-gate/` over the 31-2 scoring seam.

### Acceptance criteria

- [ ] Calls the 31-2 scoring seam for the 20 drills and aggregates per-pair verdicts against
      `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS` (16; read from the constant, never inline).
- [ ] **Sole server-side writer of `toneGatePassed`/`toneGatePassedAt`** on `PhaseGate` (registered
      learner), server-side only, never from a client request body (AC6; DB assertion).
- [ ] **Guest token issuance-on-pass:** on a pass, issues the server-signed HttpOnly `toneGateToken`
      via `ToneGateTokenService` (`scope: "tone_gate"`, env, 24 h TTL); cookie set only on pass.
- [ ] Below threshold returns `retry with guidance` naming every failing tone pair (pair id + pair
      text + tone pattern); never a score-only failure.
- [ ] **No fallback scoring path:** scorer unavailable/errors → error outcome, never a pass; test
      simulates scorer unavailability (Epic 29 AC2). No stub/mock production scorer, no client pass
      computation.
- [ ] Any endpoint used is declared in `ROUTE_PATTERNS` (`toneGateAttempts` from 31-2); no endpoint
      invented.

### Rules

- **Q11 gate (31-1)** and the 31-2 scoring seam must be green; **Epic 34 dependency** for the guest
  attempt budget (31-5 consumes `IAIQuota`; this story owns neither counters nor `AICallLog`).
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
- Not done / limitations: blocked on 31-1 (Q11 record), 31-2 (seam), 31-5/Epic 34 (budget)
