---
purpose: "Story 34-3 — AICallLog model on monthly partitions, additive migration, repository, single write path and QuotaCounterStore"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-3: `AICallLog` Persistence, Write Path & Counter Store

**Status:** completed

## Requirement

**As a** backend engineer, **I want** `AICallLog` on monthly partitions and one write path that
inserts the row and increments the counters, **so that** cost truth is never orphaned from the call.

Mirrors the `ActivityEvent` precedent (Epic 32) exactly, with the usage/cost and outcome columns of
D3 / D11.

### Acceptance criteria

- [x] `model AICallLog` with the column set of the README's `AICallLog` table (no `@id`, no `@@map`,
      composite `@@id([id, createdAt])`, indexes `(surface, createdAt)`, `(userId, createdAt)`,
      `(guestKey, createdAt)`, no FK) + hand-written ADDITIVE migration
      `20261218010000_add_ai_call_log`: `PARTITION BY RANGE ("createdAt")`, PK
      `("id","createdAt")`, `DEFAULT CURRENT_TIMESTAMP`, monthly children `AICallLog_2026_12` /
      `AICallLog_2027_01`, three indexes, commented reversal. _Verify: static assertion test
      (statement shape, partition bounds match names, reversal commented); `npx prisma validate` +
      `generate`._
- [x] `AICallLogRepository` (`insert`, `ensureMonthPartition`; sole file touching `prisma.aICallLog`) + `partition-naming.ts` with `^AICallLog_(\d{4})_(\d{2})$`. _Verify: SQL-string tests +
      naming tests._
- [x] `QuotaCounterStore` (interface: `guestConsume`, `hgetall`, `incrementHash`, `incrementString`,
      `setHashField`, `getString`, `setNxEx`, `setEx`, `get`; plus `kind` (`"redis"` | `"memory"`))
      on the raw ioredis client (Lua check-and-increment) + `InMemoryQuotaCounterStore` fallback
      when `RedisClient.getClient()` is `null`; key formats and
      UTC-midnight + 1 h `EXPIREAT` per the README. _Verify: counter-store unit tests (fake redis +
      memory: Lua args, TTL, atomic exceed)._
- [x] `AICallLogWriter.record(entry)` — strict Zod entry schema (no PII keys, no audio), id generated
      before insert, `createdAt` from the DB default, `HINCRBY aicall:<userId>:<date>` (registered) /
      `INCRBY guestspend:<date>` (guest) + breaker check hook; awaited by the gateway, catches + logs
      its own failures. _Verify: writer unit tests (row shape, counter calls, failure swallowed, Zod
      rejects PII key, empty usage → zeros)._

### Rules

- `CacheService` and `RedisLockManager` are not modified; the counter store is module-local.
- The writer never fails the AI response; a DB insert failure returns a synthetic handle + error log;
  Redis absent → memory counter (per-instance limitation, documented).
- Key TTL uses the insert's UTC date (midnight crossing); guest with null `userId` and null `guestKey`
  → no counter write.
- Hand-write the SQL; never run `prisma migrate reset`; no partition DDL is applied to the shared dev
  DB.

## Verification

| Command                                            | Result                                                                             |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/ai` | Pass — 10 files / 70 tests                                                         |
| `npm run typecheck --workspace=@mandarin/backend`  | Pass — 0 errors                                                                    |
| `cd apps/backend && npx prisma validate`           | Pass — schema valid; `npx prisma generate` regenerated the client with `aICallLog` |
| `npm run check:module-boundaries`                  | Pass — 0 violations, naming guard clean                                            |
| `npm run lint --workspace=@mandarin/backend`       | Pass — 0 errors                                                                    |
| `npm run format:check:changed`                     | Pass — 14 checked, every changed file formatted                                    |

## Status

- Commits: `model AICallLog` + hand-written additive migration `20261218010000_add_ai_call_log`
  (`PARTITION BY RANGE ("createdAt")`, composite PK, `AICallLog_2026_12` / `AICallLog_2027_01`,
  three indexes, commented reversal) + static shape assertion test; `AICallLogRepository`
  (`insert` with pre-generated id + DB-default `createdAt`, `ensureMonthPartition`) +
  `partition-naming.ts`; `QuotaCounterStore` (Lua `guestConsume`, hash/string ops, `setNxEx`, raw
  ioredis + `InMemoryQuotaCounterStore` fallback, UTC-midnight + 1 h `EXPIREAT`); `AICallLogWriter`
  (strict Zod entry schema with PII denylist, row insert, `aicall:`/`guestspend:` increments,
  breaker hook, failure swallowing); `AiModule` providers + tests.
- Deviations: `QuotaCounterStore` also exposes `setHashField` (needed to record
  `conv.sessionId` in the guest-quota hash for 34-5). Counter increments still run when the row
  insert fails (fail-safe guest-spend accounting) using the synthetic handle's UTC date.
- Not done / limitations: persistence + write path only; the gateway is 34-4, the retention job is
  34-11, the scratch-DB drop proof is 34-12.
