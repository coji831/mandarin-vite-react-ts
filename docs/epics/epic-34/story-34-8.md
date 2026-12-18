---
purpose: "Story 34-8 — guest-spend circuit breaker: guestspend:<date> at $10/day flips guest AI to cache-only until the end of the UTC day"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-8: Guest-Spend Circuit Breaker

**Status:** planned

## Requirement

**As a** backend engineer (operator), **I want** a $10/day global guest-spend breaker that flips
guest AI to cache-only for the rest of the UTC day, **so that** worst-case guest spend is bounded
without a deploy.

Values live in the flag store (`ai.cost.guestDailyBreakerUsd`, `ai.breaker.guestCacheOnlyUntil`); the
trip behaviour is D9.

### Acceptance criteria

- [ ] `modules/ai/services/ai-breaker.service.ts` (`AiBreakerService.trip(now)`): sets
      `ai.breaker.guestCacheOnlyUntil` = end of the current UTC day (ISO) and `SET guestbreaker:<date>` (TTL to day end); trip is idempotent (already active → no-op, no second
      write). _Verify: unit tests with fake store + fake flags + fake timers._
- [ ] `AICallLogWriter` guest path: after `INCRBY guestspend:<date>` compares the new total to
      `ai.cost.guestDailyBreakerUsd × 1e6` (threshold read from the flag each evaluation); on
      crossing calls `AiBreakerService.trip(now)` — one DB write on the trip, no per-call DB write.
      _Verify: writer trip test._
- [ ] `QuotaService.consume` returns `{ allowed: false, reason: "breaker_cache_only" }` for guest
      generation while active (flag timestamp in the future or Redis mirror present); TTS and any
      future guest consumer map it to 429 `AI_CACHE_ONLY`. _Verify: breaker read test; TTS 429
      `AI_CACHE_ONLY` test._
- [ ] Reset is passive at UTC midnight (fake-timer test: next-day guest allowed again); a manual kill
      switch = the flag set to a far-future ISO timestamp. Registered calls never increment
      `guestspend`. _Verify: rollover + manual-override tests._

### Rules

- The breaker affects guest generation only — registered users and cache-first reads are untouched;
  cache-first reads never call `consume`.
- Redis mirror absent (DB flag only) or DB write failed (Redis only) → the breaker is still active.
- No new env var; the breaker threshold and alert thresholds are flag-store keys.

## Verification

| Command                                                              | Result       |
| -------------------------------------------------------------------- | ------------ |
| `cd apps/backend && npx vitest run src/modules/ai src/modules/audio` | TBD at close |
| `npm run typecheck --workspace=@mandarin/backend`                    | TBD at close |
| `npm test` (changed)                                                 | TBD at close |
| `npm run check:module-boundaries`                                    | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: breaker + trip only; the cost alert at 80 % of the cap is 34-10.
