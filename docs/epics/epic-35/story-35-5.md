---
purpose: "Story 35-5 — new modules/study module, guarded GET /v1/study/queue, band allocator + anti-grind rebalancer, closed tracks, band property test"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-5: Study-Queue Composer Core — Route, Guard, Bands, Closed Tracks, Anti-Grind

**Status:** planned

## Requirement

**As a** backend engineer, **I want** one guarded queue route and a band allocator that is also the
AC5 rebalancer, **so that** `standard_hsk` gets a banded queue and the composer is closed over the two
tracks.

No `/v1/study/*` route, key or module exists today; `RequireToneGateGuard` is shipped but mounted on
no production route (P6, P13; D4, D5).

### Acceptance criteria

- [ ] New backend module `apps/backend/src/modules/study/`; `GET /v1/study/queue?limit=` wired with
      `@UseGuards(OptionalAuthGuard, RequireToneGateGuard)`, `ROUTE_PATTERNS.studyQueue`, OpenAPI path + parity test; route-matrix queue-half test (unpassed → 403 `TONE_GATE_REQUIRED`, fixture pass
      → 200, guest ±token). _Verify: route-matrix test._
- [ ] `limit` default 20, range 10–50, else 400 `VALIDATION_ERROR`; `LOAD_FAILED` 500 envelope.
      _Verify: validator tests._
- [ ] Midpoint allocation (45 % / 42.5 % / 12.5 %) with largest-remainder integer rounding; a short
      band spills in band order (`listening_speaking → reading_recognition → writing`) with
      `degraded: true`; a 100 %-recognition request is rebalanced when bands are available (AC5).
      _Verify: unit tests._
- [ ] `fast_casual` → `activeTrack: "fast_casual"`, empty `bands`/`blocks`, `degraded: false`;
      `track: null` and guest-with-token → `activeTrack: null`, empty; one `switch (track)` (AC6).
      _Verify: unit tests._
- [ ] Property test over generated learner states: simulated week, every non-degraded queue in bands
      (AC1). _Verify: seeded PRNG, 7 compose calls per week, integer bound comparison, `degraded`
      asserted explicitly._

### Rules

- JSON field names are camelCase (`activeTrack`, `skillWeights`, `skillMode`); closed enum values stay
  snake_case.
- No new error constants — reuse `TONE_GATE_REQUIRED`, `VALIDATION_ERROR`, `LOAD_FAILED`.
- `RequireToneGateGuard` needs `ToneGatePassRepository`/`ToneGateTokenService` in the study module
  providers; copy the hermetic probe pattern from `require-tone-gate.http.test.ts`.
- OpenAPI parity: `ROUTE_PATTERNS.studyQueue === spec path`; add the `StudyQueueResponse` schema.
- Candidate pools/rules beyond what the allocator needs land in 35-6/35-7.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `npm run check:module-boundaries`                 | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: route + allocator only; candidate selection lands in 35-6/35-7.
