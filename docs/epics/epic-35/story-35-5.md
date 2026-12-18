---
purpose: "Story 35-5 — new modules/study module, guarded GET /v1/study/queue, band allocator + anti-grind rebalancer, closed tracks, band property test"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-5: Study-Queue Composer Core — Route, Guard, Bands, Closed Tracks, Anti-Grind

**Status:** completed

## Requirement

**As a** backend engineer, **I want** one guarded queue route and a band allocator that is also the
AC5 rebalancer, **so that** `standard_hsk` gets a banded queue and the composer is closed over the two
tracks.

No `/v1/study/*` route, key or module exists today; `RequireToneGateGuard` is shipped but mounted on
no production route (P6, P13; D4, D5).

### Acceptance criteria

- [x] New backend module `apps/backend/src/modules/study/`; `GET /v1/study/queue?limit=` wired with
      `@UseGuards(OptionalAuthGuard, RequireToneGateGuard)`, `ROUTE_PATTERNS.studyQueue`, OpenAPI path + parity test; route-matrix queue-half test (unpassed → 403 `TONE_GATE_REQUIRED`, fixture pass
      → 200, guest ±token). _Verify: route-matrix test._
- [x] `limit` default 20, range 10–50, else 400 `VALIDATION_ERROR`; `LOAD_FAILED` 500 envelope.
      _Verify: validator tests._
- [x] Midpoint allocation (45 % / 42.5 % / 12.5 %) with largest-remainder integer rounding; a short
      band spills in band order (`listening_speaking → reading_recognition → writing`) with
      `degraded: true`; a 100 %-recognition request is rebalanced when bands are available (AC5).
      _Verify: unit tests._
- [x] `fast_casual` → `activeTrack: "fast_casual"`, empty `bands`/`blocks`, `degraded: false`;
      `track: null` and guest-with-token → `activeTrack: null`, empty; one `switch (track)` (AC6).
      _Verify: unit tests._
- [x] Property test over generated learner states: simulated week, every non-degraded queue in bands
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

| Command                                                 | Result                                                                                                                                                |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`       | Pass — `tsc --noEmit`, 0 errors                                                                                                                       |
| `npm run typecheck`                                     | Pass — backend + shared-utils, 0 errors                                                                                                               |
| `npm test` (changed)                                    | Pass — backend 12 files / 83 tests (study + updated parity/coverage); shared-constants 9 / 73; shared-utils 3 / 82; frontend no changed tests         |
| `npm run test:full --workspace=@mandarin/backend`       | Pass — 177 files / 1827 tests                                                                                                                         |
| `cd apps/backend && npx vitest run src/modules/study …` | Pass — study module (unit, composer, allocator, property, HTTP route matrix, module DI, OpenAPI), optional-auth coverage + goal-router parity 12 / 83 |
| `npm run lint`                                          | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                                   |
| `npm run build`                                         | Pass — all workspaces build (backend `tsc` + openapi copy, frontend `tsc -b && vite build`)                                                           |
| `npm run check:module-boundaries`                       | Pass — shared never imports features/modules; naming guard clean                                                                                      |
| `npm run format:check:changed`                          | Pass — all changed files formatted                                                                                                                    |
| `npm run check:doc-links`                               | Pass — no broken doc links                                                                                                                            |

## Status

- Commits: `feat(story-35-5): add guarded banded study queue route and composer` — new
  `apps/backend/src/modules/study/` (types, `StudyQueueRepository`,
  `StudyQueueCandidateProvider` seam, `StudyQueueComposer` closed-track switch, `band-allocator`
  with AC5 rebalance, `StudyQueueService`, `StudyNestController` + `StudyModule`), registered in
  `app.module.ts`; OpenAPI `/v1/study/queue` path + `StudyQueue*`/`FormulaicChunkFrame` schemas
  (65 paths / 22 modules header); goal-router parity + optional-auth coverage inventories updated;
  tests for limit validation, allocation rounding, spill/degraded, AC5 rebalance, AC6 closure,
  route-matrix queue half, module DI, repository/provider mapping and the seeded AC1 property test.
- Not done / limitations: route + allocator only — full recognition reachability, strict
  writing-subset query and grammar ordering land in 35-6; PS-02 suppression, confusable
  interleaving and chunk frames land in 35-7. Integer band bounds are mathematically infeasible at
  queue sizes 11–13, so those sizes report `degraded: true` with the offending bands `inBounds:
false` rather than silently violating the invariant.
