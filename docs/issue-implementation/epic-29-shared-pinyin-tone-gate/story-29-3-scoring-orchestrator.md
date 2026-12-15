---
purpose: "Implementation spec for story 29.3 — the gate scoring orchestrator over Epic 31's tone-pair seam, with no fallback scoring path and guidance naming failing pairs"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 29-3: Gate Scoring Orchestrator (No Fallback)

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-3-scoring-orchestrator.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-3-scoring-orchestrator.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — blocked on 34 → 31 → Q11; ACs added 2026-12-15 for the moved clauses: sole server-side writer of `toneGatePassed` (from Story 29-2 AC4) and guest-token issuance-on-pass (from Story 29-4 AC3)

## Technical Scope

The gate orchestrator scores the 20 minimal-pair drills by calling Epic 31's tone-pair scoring seam,
aggregates per-pair verdicts, compares the aggregate against `GATE_THRESHOLDS`, writes the pass
server-side for a registered learner, and returns `retry with guidance` naming the failing tone pairs
on a below-threshold result. When the scorer is unavailable, it returns an error and **never** a pass:
there is no fallback scoring path.

Measured 2026-12-14: `apps/backend/src/modules/` has **16** modules including `tone-gate` (landed in
29-1/29-4: drills + status) and none is an ASR/scoring module; `ROUTE_PATTERNS` declares
`toneGateDrills` (`:36`) and `toneGateStatus` (`:37`) but no scoring endpoint; Epic 31 is unbuilt and
Q11-gated. The orchestrator extends the existing `apps/backend/src/modules/tone-gate/` module. The
owner-approved endpoint decision (2026-12-14) is `toneGateAttempts = "/v1/tone-gate/attempts"` (POST,
`OptionalAuthGuard`); it is **not yet declared in `ROUTE_PATTERNS`** and must be added in the 29-3
commit before it is documented as existing.

**Files:**

- `apps/backend/src/modules/tone-gate/…` — update: orchestrator over Epic 31's seam, pass write,
  guidance payload, guest token issuance-on-pass (module exists from 29-1/29-4)
- `packages/shared-constants/src/index.js` — update: declare `toneGateAttempts =
"/v1/tone-gate/attempts"` (owner-approved decision) in the same commit
- `apps/backend/src/config/gate-thresholds.ts` — consumed: `TONE_GATE_MIN_CORRECT_PAIRS = 16`
  (owner-approved 2026-12-14, added by 29.2)
- tests for pass, below-threshold guidance and no-fallback — **NEW**

## Implementation Details

### Orchestration contract (planned)

1. Receive the 20 drill results for the current attempt.
2. Call **Epic 31's** tone-pair scoring seam per drill (Epic 29 owns aggregation, threshold and
   guidance; 31 owns per-drill scoring). The 31 → 29 contract must carry per-syllable tone verdict and
   the failing-pair identity.
3. Compare the aggregate against `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 = 80%;
   pass = `correctPairs >= threshold`; owner-approved 2026-12-14, Story 29.2).
4. Pass → write `toneGatePassed = true`, `toneGatePassedAt = now` on `PhaseGate` (registered path).
5. Below threshold → return `retry with guidance`. Guidance payload names every failing pair:

```json
{
  "outcome": "retry_with_guidance",
  "failingPairs": [{ "id": "<drill id>", "pair": "<pair text>", "tonePattern": "<tone pattern>" }]
}
```

6. Scorer unavailable / error → return an error outcome. **Never** a pass.

### No-fallback rule (AC2)

- No local scorer, no stub, no hard-coded pass.
- A test asserts that with the scorer unavailable the orchestrator errors and never returns a pass.
- No client-side pass computation.

### Endpoints

`toneGateDrills` (`GET /v1/tone-gate/drills`) and `toneGateStatus` (`GET /v1/tone-gate/status`) already
exist from 29-1/29-4. Owner-approved 2026-12-14: `toneGateAttempts = "/v1/tone-gate/attempts"` (POST,
`OptionalAuthGuard`) for this story — **not yet declared in `ROUTE_PATTERNS`**, must be added there in
the same commit that adds the endpoint; no other path is invented.

## Architecture Integration

```
Gate wizard surface (29.6)
        │ recorded drills
        ▼
Gate scoring orchestrator (29.3)
        │ calls
        ▼
Epic 31 tone-pair scoring seam (unbuilt, Q11-gated)  ◄── Epic 34 quota counters (unbuilt)
        │ per-pair verdicts
        ▼
Orchestrator: aggregate vs GATE_THRESHOLDS (29.2)
        ├── pass   ──► PhaseGate.toneGatePassed = true  (registered)
        └── fail   ──► retry with guidance (names failing pairs)
        └── scorer unavailable ──► error, never pass
```

## Technical Challenges & Solutions

**Problem:** a gate that measures nothing is worse than no gate (epic boundary and BM-3), and the
scorer is a separate unbuilt epic (31, Q11-gated). **Solution:** B1 — call 31's tone-pair seam and own
aggregation/threshold/guidance in 29; forbid any fallback path (option B3) and assert its absence in a
test (AC2). B2 (a dedicated batch tone-pair endpoint on 31) was rejected because it blurs ownership of
the gate rule/threshold.

**Problem:** below-threshold feedback is only useful if it names what to review. **Solution:** the
guidance payload carries failing pair id + pair text + tone pattern (AC4).

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-14: `toneGateDrills` (`:36`) and `toneGateStatus` (`:37`) exist from
      29-1/29-4; `toneGateAttempts` is **not** in `ROUTE_PATTERNS` and is documented only as the
      owner-approved 29-3 decision, never as existing; no scoring endpoint exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (17 modules
      including `tone-gate` and `goal-router`, no ASR/scoring module; 16 modules / 15 features at the
      2026-12-14 check) and `apps/frontend/src/features/` (16 features; 15 at the 2026-12-14 check)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — the pass
      is written to Postgres `PhaseGate`; scoring comes from Epic 31's seam (unbuilt)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14; re-verified 2026-12-15 (Epic 27–30 reconciliation pass — date still current)

## Testing Implementation

Planned verification (not yet run — blocked on 34 → 31 → Q11):

| Check                                                              | Result            |
| ------------------------------------------------------------------ | ----------------- |
| Pass path writes `toneGatePassed` + timestamp server-side          | not run (blocked) |
| Below-threshold returns `retry with guidance` naming failing pairs | not run (blocked) |
| Scorer unavailable → error, never pass (AC2)                       | not run (blocked) |
| No scoring stub / no client-side pass computation                  | not run (blocked) |
