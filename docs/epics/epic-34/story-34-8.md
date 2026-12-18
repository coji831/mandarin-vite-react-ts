---
purpose: "Story 34-8 — guest-spend circuit breaker: guestspend:<date> at $10/day flips guest AI to cache-only until the end of the UTC day"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-8: Guest-Spend Circuit Breaker

**Status:** completed

## Requirement

**As a** backend engineer (operator), **I want** a $10/day global guest-spend breaker that flips
guest AI to cache-only for the rest of the UTC day, **so that** worst-case guest spend is bounded
without a deploy.

Values live in the flag store (`ai.cost.guestDailyBreakerUsd`, `ai.breaker.guestCacheOnlyUntil`); the
trip behaviour is D9.

### Acceptance criteria

- [x] `modules/ai/services/ai-breaker.service.ts` (`AiBreakerService.trip(now)`): sets
      `ai.breaker.guestCacheOnlyUntil` = end of the current UTC day (ISO) and `SET guestbreaker:<date>` (TTL to day end); trip is idempotent (already active → no-op, no second
      write). _Verify: unit tests with fake store + fake flags + fake timers._
- [x] `AICallLogWriter` guest path: after `INCRBY guestspend:<date>` compares the new total to
      `ai.cost.guestDailyBreakerUsd × 1e6` (threshold read from the flag each evaluation); on
      crossing calls `AiBreakerService.trip(now)` — one DB write on the trip, no per-call DB write.
      _Verify: writer trip test._
- [x] `QuotaService.consume` returns `{ allowed: false, reason: "breaker_cache_only" }` for guest
      generation while active (flag timestamp in the future or Redis mirror present); TTS and any
      future guest consumer map it to 429 `AI_CACHE_ONLY`. _Verify: breaker read test; TTS 429
      `AI_CACHE_ONLY` test._
- [x] Reset is passive at UTC midnight (fake-timer test: next-day guest allowed again); a manual kill
      switch = the flag set to a far-future ISO timestamp. Registered calls never increment
      `guestspend`. _Verify: rollover + manual-override tests._

### Rules

- The breaker affects guest generation only — registered users and cache-first reads are untouched;
  cache-first reads never call `consume`.
- Redis mirror absent (DB flag only) or DB write failed (Redis only) → the breaker is still active.
- No new env var; the breaker threshold and alert thresholds are flag-store keys.

## Verification

| Command                                                              | Result                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/ai src/modules/audio` | Pass — 22 files / 189 tests (incl. `ai-breaker.service.test.ts` 12) |
| `npm run test:full --workspace=@mandarin/backend`                    | Pass — 154 files / 1600 tests                                       |
| `npm run typecheck --workspace=@mandarin/backend`                    | Pass — 0 errors                                                     |
| `npm run check:module-boundaries`                                    | Pass — 0 violations, naming guard clean                             |
| `npm run lint`                                                       | Pass — 0 errors (30 pre-existing frontend warnings)                 |
| `npm run build`                                                      | Pass — all workspaces built                                         |
| `npm run format:check:changed`                                       | Pass — 5 changed files checked (plus the story doc), all formatted  |

## Status

- Commits: `AiBreakerService` (`trip(now)`, `onGuestSpend(totalMicros, date)`, `status(now)`) sets
  `ai.breaker.guestCacheOnlyUntil` to the end of the UTC day and mirrors `guestbreaker:<date>` with
  TTL to day end; trip is idempotent (flag future or mirror present → no second write) and survives
  either write failing; `AiModule` wires the breaker into `AICallLogWriter` via its `onGuestSpend`
  hook (threshold read from `ai.cost.guestDailyBreakerUsd` on each evaluation), exports it and is
  resolved by `ai.module.test.ts`; `QuotaService.consume` (built in 34-5) answers
  `breaker_cache_only` for guests while the flag is future or the mirror exists, and
  `toQuotaHttpException` maps it to 429 `AI_CACHE_ONLY` (the TTS branch test in 34-7 + this story's
  TTS consume/mapping test); unit tests cover threshold/crossing, idempotent trip, one-write-per-trip,
  passive UTC-midnight reset, manual far-future kill switch, DB-failed/Redis-only and
  Redis-failed/DB-only survival, writer hook trip and registered-calls-never-trip.
- Deviations: `onGuestSpend` computes the day end from the `guestspend:<date>` key passed by the
  writer (matching the mirror key and surviving a midnight crossing); `status(now)` is exposed on the
  service for the 34-10 cost snapshot's `breakerTrip`/`cacheOnlyUntil` read.
- Not done / limitations: breaker + trip only; the cost alert at 80 % of the cap is 34-10.
