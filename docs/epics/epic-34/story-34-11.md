---
purpose: "Story 34-11 — AICallLog retention: partition ensure, 6-month payload scrub, 24-month guarded drop and the daily in-process timer"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-11: `AICallLog` Retention & Scheduled Drop Job

**Status:** planned

## Requirement

**As a** backend engineer (operator), **I want** `AICallLog` to lose free-text payload at 6 months and
whole partitions at 24 months, on a guarded daily schedule, **so that** user text is minimized
without losing the 24-month aggregate history.

OI-4 two-tier retention (D10); the first timer in the tree that deletes data, so every guard is
tested.

### Acceptance criteria

- [ ] `modules/ai/services/ai-call-retention.service.ts` `AICallRetentionService`: `onModuleInit`
      ensures the current + next UTC month partitions; daily timer
      (`AI_CALL_RETENTION_INTERVAL_MS`, default `86400000`, clamp ≥ 60000, `unref()`'d, cleared in
      `onModuleDestroy`) gated by `ai.retention.enabled`. _Verify: fake-timer tests (interval cleared
      on destroy); `.env.example` + `shared/config/index.ts` document the var._
- [ ] `runRetention(now)`: for each `AICallLog_YYYY_MM` partition from `listMonthPartitions`
      (`pg_inherits` / `pg_class`), never the current or next month: (1) partition **end** ≤ now −
      `ai.retention.fullPayloadMonths` (6) → idempotent
      `UPDATE "AICallLog" SET "promptText"=NULL, "responseText"=NULL, "payloadScrubbed"=true WHERE "createdAt" >= $from AND "createdAt" < $to AND "payloadScrubbed" = false`; (2) partition end ≤
      now − `ai.retention.aggregateMonths` (24) → `DROP TABLE IF EXISTS "AICallLog_YYYY_MM"` after
      the `^AICallLog_(\d{4})_(\d{2})$` regex check. _Verify: unit tests (fake repo + fake flags +
      fake timers: scrub/drop selection, guards, never current/next month, disabled dry-run,
      idempotent second run)._
- [ ] Repository helpers `listMonthPartitions`, `scrubPayload`, `dropPartition` on
      `AICallLogRepository` (`DROP` only via validated names and `prisma.$executeRawUnsafe`, activity
      precedent). _Verify: repository SQL-string tests + static partition-name regex tests._
- [ ] Disabled / empty config → defaults 6 / 24; flag off → no DDL, dry-run log line only; DB error
      → logged, timer continues; no partitions → no-op. _Verify: unit tests._

### Rules

- Whole partitions only — no `deleteBefore` boundary row delete; a partially aged partition is
  untouched.
- The current and next month are never scrubbed or dropped; the kill switch is
  `ai.retention.enabled` (default `true`).
- No `setInterval` leak; the scratch-DB drop proof runs on a separate `DATABASE_URL`, never the
  shared dev DB.

## Verification

| Command                                            | Result       |
| -------------------------------------------------- | ------------ |
| `cd apps/backend && npx vitest run src/modules/ai` | TBD at close |
| `npm run typecheck --workspace=@mandarin/backend`  | TBD at close |
| `npm test` (changed)                               | TBD at close |
| `npm run check:module-boundaries`                  | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: the scratch-DB drop evidence is recorded in the 34-12 verification
  artifact; a cron/ops runner remains out of scope (the timer is in-process, `unref()`'d).
