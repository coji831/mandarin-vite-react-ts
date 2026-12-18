---
purpose: "Story 34-5 — QuotaService implementing IAIQuota: guest demo meters, registered user budget read, idempotency memo, breaker read and guest identity"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-5: `QuotaService` (`IAIQuota`)

**Status:** completed

## Requirement

**As a** backend engineer, **I want** one service implementing `IAIQuota` over the counter store and
flag store, **so that** any AI feature asks one contract before spending.

Consume is a pre-call check/reserve; the registered-user token increment happens at the `AICallLog`
write path, never here (D7, D8).

### Acceptance criteria

- [x] `modules/ai/services/quota.service.ts`: `QuotaService implements IAIQuota`, provided as
      `AI_QUOTA`; `consume` — breaker check first (`ai.breaker.guestCacheOnlyUntil` / Redis mirror →
      `breaker_cache_only`); guest: atomic `guestConsume` on `guestquota:<date>:<guestKey>` checking
      the shared 5/day bucket and the per-feature sub-cap; conversation: 1 session (first `sessionId`
      recorded) ≤ 5 turns/day; TTS: 2/day; registered: read `aicall:<userId>:<date>` and deny
      `user_budget_exhausted` when `inputTokens ≥ 100k` or `outputTokens ≥ 50k` (flag values).
      _Verify: unit tests (fake counter store) for every reason code, bucket + sub-cap interaction,
      conversation session/turn matrix, breaker read._
- [x] `Idempotency-Key` memo: `quota:charge:<owner>:<key>` — claimed atomically with `SET NX EX 10`
      (pending placeholder) before `evaluate()`, then overwritten with the final decision via
      `SET EX 86400`; a concurrent duplicate waits for the stored decision and returns it with
      `replayed: true`, so only the claim winner charges the meters (wait budget exceeded → warn +
      evaluate without memo). _Verify: idempotency replay test._
- [x] `state()` returns `{ used, limits, breaker }`. _Verify: `state` test._
- [x] `resolveAIGuestKey(req)` (`sha256(deviceUserId + "|" + ip + "|" + fingerprint).slice(0, 16)`,
      missing parts `"na"`), `X-Device-Id` + `X-Client-Fingerprint` in `CORS_ALLOWED_HEADERS`
      (`apps/backend/src/nest/cors-options.ts`), `toQuotaHttpException(decision)` →
      `429 { code, message, reason, requestId }` (`QUOTA_EXHAUSTED` | `AI_CACHE_ONLY`).
      _Verify: guest-identity tests, CORS test update, helper mapping test._
- [x] Counter-store integration test: parallel consumes never exceed the cap (atomic Lua).
      _Verify: `describe.skipIf` integration test._

### Rules

- `consume` returns a decision; the consumer throws (`toQuotaHttpException`) — `IAIQuota` never
  throws for a denial.
- No counter write for registered users at consume (tokens increment at the log write path); TTS
  charge-once rides the caller's request idempotency key.
- The guest key is never logged raw; all keys roll at UTC midnight.
- No counter write for a guest-less internal call (no `userId`, no `guestKey`): allowed, `limit: null`.

## Verification

| Command                                                                                                                        | Result                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/ai`                                                                             | Pass — 15 files / 117 tests (`src/modules/ai src/nest` 24 files / 182 tests)        |
| `npm run typecheck --workspace=@mandarin/backend`                                                                              | Pass — 0 errors                                                                     |
| `npm test` (changed)                                                                                                           | Pass — backend, frontend, shared-constants, shared-utils changed-scope suites green |
| `npm run check:module-boundaries`                                                                                              | Pass — 0 violations, naming guard clean                                             |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/ai/quota-counter-atomicity.test.ts` | Pass — 2 tests (memory + Redis Lua parallel cap: 25 parallel → exactly 5 allowed)   |
| `npm run lint --workspace=@mandarin/backend`                                                                                   | Pass — 0 errors                                                                     |
| `npm run format:check:changed`                                                                                                 | Pass — 16 checked, every changed file formatted                                     |

## Status

- Commits: `QuotaService` implementing `IAIQuota` (breaker check first; guest shared bucket + per
  feature sub-cap via atomic `guestConsume`; conversation 1-session/5-turn matrix with
  `conv.sessionId` recorded; TTS 2/day; `exam_prep_summary` guest-denied; `asr` pass-through;
  registered `aicall:<userId>:<date>` budget; guest-less internal allow; `Idempotency-Key` memo;
  `state()`); `resolveAIGuestKey` + `X-Device-Id` / `X-Client-Fingerprint` in
  `CORS_ALLOWED_HEADERS`; `toQuotaHttpException` (`429 { code, message, reason, requestId }`);
  `AI_QUOTA` provider; unit tests (every reason code, bucket+sub-cap, conversation matrix, breaker,
  idempotency, state, guest identity, HTTP mapping, CORS) + `quota-counter-atomicity` integration
  test.
- Deviations: the global `AppExceptionFilter` now passes an optional `reason` field through
  (additive; absent on all existing errors) so the 429 envelope matches the story's shape;
  `QuotaCounterStore` carries `setHashField` for `conv.sessionId`; `quota-time.ts` centralises the
  UTC key/rollover helpers; the optional-auth coverage inventory lists the three new non-parameter
  `userId` interface properties.
- Not done / limitations: the contract is served; the three existing seams consume it in 34-6, TTS in
  34-7, the breaker trip in 34-8; conversation call site is epic 43.
