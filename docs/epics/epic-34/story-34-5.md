---
purpose: "Story 34-5 — QuotaService implementing IAIQuota: guest demo meters, registered user budget read, idempotency memo, breaker read and guest identity"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-5: `QuotaService` (`IAIQuota`)

**Status:** planned

## Requirement

**As a** backend engineer, **I want** one service implementing `IAIQuota` over the counter store and
flag store, **so that** any AI feature asks one contract before spending.

Consume is a pre-call check/reserve; the registered-user token increment happens at the `AICallLog`
write path, never here (D7, D8).

### Acceptance criteria

- [ ] `modules/ai/services/quota.service.ts`: `QuotaService implements IAIQuota`, provided as
      `AI_QUOTA`; `consume` — breaker check first (`ai.breaker.guestCacheOnlyUntil` / Redis mirror →
      `breaker_cache_only`); guest: atomic `guestConsume` on `guestquota:<date>:<guestKey>` checking
      the shared 5/day bucket and the per-feature sub-cap; conversation: 1 session (first `sessionId`
      recorded) ≤ 5 turns/day; TTS: 2/day; registered: read `aicall:<userId>:<date>` and deny
      `user_budget_exhausted` when `inputTokens ≥ 100k` or `outputTokens ≥ 50k` (flag values).
      _Verify: unit tests (fake counter store) for every reason code, bucket + sub-cap interaction,
      conversation session/turn matrix, breaker read._
- [ ] `Idempotency-Key` memo: `quota:charge:<owner>:<key>` — claimed atomically with `SET NX EX 10`
      (pending placeholder) before `evaluate()`, then overwritten with the final decision via
      `SET EX 86400`; a concurrent duplicate waits for the stored decision and returns it with
      `replayed: true`, so only the claim winner charges the meters (wait budget exceeded → warn +
      evaluate without memo). _Verify: idempotency replay test._
- [ ] `state()` returns `{ used, limits, breaker }`. _Verify: `state` test._
- [ ] `resolveAIGuestKey(req)` (`sha256(deviceUserId + "|" + ip + "|" + fingerprint).slice(0, 16)`,
      missing parts `"na"`), `X-Device-Id` + `X-Client-Fingerprint` in `CORS_ALLOWED_HEADERS`
      (`apps/backend/src/nest/cors-options.ts`), `toQuotaHttpException(decision)` →
      `429 { code, message, reason, requestId }` (`QUOTA_EXHAUSTED` | `AI_CACHE_ONLY`).
      _Verify: guest-identity tests, CORS test update, helper mapping test._
- [ ] Counter-store integration test: parallel consumes never exceed the cap (atomic Lua).
      _Verify: `describe.skipIf` integration test._

### Rules

- `consume` returns a decision; the consumer throws (`toQuotaHttpException`) — `IAIQuota` never
  throws for a denial.
- No counter write for registered users at consume (tokens increment at the log write path); TTS
  charge-once rides the caller's request idempotency key.
- The guest key is never logged raw; all keys roll at UTC midnight.
- No counter write for a guest-less internal call (no `userId`, no `guestKey`): allowed, `limit: null`.

## Verification

| Command                                            | Result       |
| -------------------------------------------------- | ------------ |
| `cd apps/backend && npx vitest run src/modules/ai` | TBD at close |
| `npm run typecheck --workspace=@mandarin/backend`  | TBD at close |
| `npm test` (changed)                               | TBD at close |
| `npm run check:module-boundaries`                  | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: the contract is served; the three existing seams consume it in 34-6, TTS in
  34-7, the breaker trip in 34-8; conversation call site is epic 43.
