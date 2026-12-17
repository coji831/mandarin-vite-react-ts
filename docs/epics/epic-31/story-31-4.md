---
purpose: "Story 31-4 — gate scoring orchestrator (M1, moved 29-3): aggregates the 20 per-drill POSTs over a gate attempt (drillIndex/totalDrills); sole server-side writer of toneGatePassed/toneGatePassedAt; guest toneGateToken cookie issuance-on-pass; guidance naming failing pairs; no fallback scoring path (503/504)"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 31-4: Gate Scoring Orchestrator (Moved 29-3, No Fallback)

**Status:** completed — M1

## Requirement

**As a** learner, **I want** my 20 tone-pair drills scored from my audio with guidance naming the pairs
I missed, **so that** the pass means something and I know what to review.

Moved from Epic 29 Story 29-3 (2026-12-16); this pack is the owning record. Extends
`apps/backend/src/modules/tone-gate/` over the 31-2 scoring seam.

### Acceptance criteria

- [x] Aggregates the 20 per-drill POSTs over a gate attempt (`drillIndex` / `totalDrills` per owner)
      through the 31-2 scoring seam and compares the per-pair verdicts against
      `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS` (16; read from the constant, never inline).
- [x] **Sole server-side writer of `toneGatePassed`/`toneGatePassedAt`** on `PhaseGate` (registered
      learner), server-side only, never from a client request body (AC6; DB assertion).
- [x] **Guest token issuance-on-pass:** on a pass, issues the server-signed HttpOnly `toneGateToken`
      via `ToneGateTokenService` (`scope: "tone_gate"`, env, 24 h TTL); cookie set only on pass.
- [x] Below threshold returns `retry with guidance` naming every failing tone pair (pair id + pair
      text + tone pattern); never a score-only failure.
- [x] **No fallback scoring path:** scorer unavailable/errors → 503 `SCORER_UNAVAILABLE` / 504
      `SPEECH_API_LATENCY_EXCEEDED`, never a pass; test simulates scorer unavailability (Epic 29 AC2).
      No stub/mock production scorer, no client pass computation.
- [x] Any endpoint used is declared in `ROUTE_PATTERNS` (`toneGateAttempts` from 31-2); no endpoint
      invented.

### Rules

- The 31-2 scoring seam must be green; M1 builds and tests against the fixture scorer (vendor wiring
  is M2/31-1). The guest attempt budget counter is 31's own (31-5); no Epic 34 dependency, no
  `IAIQuota`, `AICallLog` or breaker.
- A gate that measures nothing is worse than no gate — no optimistic pass.
- Failure path is guidance, not a dead end; threshold from `GATE_THRESHOLDS`.

## Verification

| Command                                                                                                                                                                                                     | Result                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pass-path assertion (16 of 20 pass, `markToneGatePassed` + timestamp, guest cookie)                                                                                                                         | passed — `ToneGateOrchestrator.test.ts` (registered write once; guest no write), `tone-gate-attempts-nest.controller.test.ts` (registered pass `markToneGatePassed(userId, Date)`; guest pass `Set-Cookie` carries `toneGateToken=`; no cookie on registered/in_progress/retry) |
| Below-threshold guidance payload assertion (failing pair id/pair/pattern)                                                                                                                                   | passed — `ToneGateOrchestrator.test.ts` (15/20 → `retry`) and `tone-gate-attempts-nest.controller.test.ts` (`failingPairs` id, `pairText` = drill.chinese, `tonePattern`)                                                                                                       |
| Scorer-unavailable test → error, never pass; 503/504 with no pass write/cookie                                                                                                                              | passed — `ToneGateOrchestrator.test.ts` (propagates `ScorerUnavailableError`, nothing stored, later replay re-scores), `tone-gate-attempts-nest.controller.test.ts` (503 `SCORER_UNAVAILABLE`, 504 `SPEECH_API_LATENCY_EXCEEDED`)                                               |
| Sole-writer static test (`toneGatePassed` / `toneGatePassedAt` writes only in `ToneGateRepository.ts`)                                                                                                      | passed — `tone-gate-pass-writer.test.ts`                                                                                                                                                                                                                                        |
| OpenAPI contract + path count (59 paths)                                                                                                                                                                    | passed — `tone-gate-attempts-openapi.test.ts`, `goal-router-openapi.test.ts`                                                                                                                                                                                                    |
| Optional-auth route inventory                                                                                                                                                                               | passed — `optional-auth-coverage.test.ts` (new `POST /v1/tone-gate/attempts` row + `GateAttemptInput.userId` exclusion)                                                                                                                                                         |
| `cd apps/backend && npx vitest run src/modules/tone-gate src/modules/speech-scoring src/nest/guards/__tests__/optional-auth-coverage.test.ts src/modules/goal-router/__tests__/goal-router-openapi.test.ts` | passed — 19 files, 162 tests                                                                                                                                                                                                                                                    |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                                                                           | passed                                                                                                                                                                                                                                                                          |
| `npm run lint --workspace=@mandarin/backend`                                                                                                                                                                | passed                                                                                                                                                                                                                                                                          |
| `cd apps/backend && npx vitest run` (full suite)                                                                                                                                                            | passed — 96 files, 972 tests                                                                                                                                                                                                                                                    |
| Node 24 full suite: `node.exe ..\..\node_modules\vitest\vitest.mjs run` (from `apps/backend`)                                                                                                               | passed — 96 files, 972 tests                                                                                                                                                                                                                                                    |
| `npm run check:doc-links`                                                                                                                                                                                   | passed                                                                                                                                                                                                                                                                          |
| `npm run format:check:changed`                                                                                                                                                                              | passed                                                                                                                                                                                                                                                                          |

## Status

- Commits: pending — governor commits
- Not done / limitations: guest attempt budget counter and signed guest-identity cookie land in 31-5
  (the controller's guest `ownerKey` is a `"guest"` placeholder until then); vendor scorer wiring is
  31-1 / M2 (M1 runs against the fixture scorer in tests and the not-configured 503 binding in
  production)
