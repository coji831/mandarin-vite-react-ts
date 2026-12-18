---
purpose: "Story 34-11 — AICallLog retention: partition ensure, 6-month payload scrub, 24-month guarded drop and the daily in-process timer"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 34-11: `AICallLog` Retention & Scheduled Drop Job

**Status:** completed

## Requirement

**As a** backend engineer (operator), **I want** `AICallLog` to lose free-text payload at 6 months and
whole partitions at 24 months, on a guarded daily schedule, **so that** user text is minimized
without losing the 24-month aggregate history.

OI-4 two-tier retention (D10); the first timer in the tree that deletes data, so every guard is
tested.

### Acceptance criteria

- [x] `modules/ai/services/ai-call-retention.service.ts` `AICallRetentionService`: `onModuleInit`
      ensures the current + next UTC month partitions; daily timer
      (`AI_CALL_RETENTION_INTERVAL_MS`, default `86400000`, clamp ≥ 60000, `unref()`'d, cleared in
      `onModuleDestroy`) gated by `ai.retention.enabled`. _Verify: fake-timer tests (interval cleared
      on destroy); `.env.example` + `shared/config/index.ts` document the var._
- [x] `runRetention(now)`: for each `AICallLog_YYYY_MM` partition from `listMonthPartitions`
      (`pg_inherits` / `pg_class`), never the current or next month: (1) partition **end** ≤ now −
      `ai.retention.fullPayloadMonths` (6) → idempotent
      `UPDATE "AICallLog" SET "promptText"=NULL, "responseText"=NULL, "payloadScrubbed"=true WHERE "createdAt" >= $from AND "createdAt" < $to AND "payloadScrubbed" = false`; (2) partition end ≤
      now − `ai.retention.aggregateMonths` (24) → `DROP TABLE IF EXISTS "AICallLog_YYYY_MM"` after
      the `^AICallLog_(\d{4})_(\d{2})$` regex check. _Verify: unit tests (fake repo + fake flags +
      fake timers: scrub/drop selection, guards, never current/next month, disabled dry-run,
      idempotent second run)._
- [x] Repository helpers `listMonthPartitions`, `scrubPayload`, `dropPartition` on
      `AICallLogRepository` (`DROP` only via validated names and `prisma.$executeRawUnsafe`, activity
      precedent). _Verify: repository SQL-string tests + static partition-name regex tests._
- [x] Disabled / empty config → defaults 6 / 24; flag off → no DDL, dry-run log line only; DB error
      → logged, timer continues; no partitions → no-op. _Verify: unit tests._

### Rules

- Whole partitions only — no `deleteBefore` boundary row delete; a partially aged partition is
  untouched.
- The current and next month are never scrubbed or dropped; the kill switch is
  `ai.retention.enabled` (default `true`).
- No `setInterval` leak; the scratch-DB drop proof runs on a separate `DATABASE_URL`, never the
  shared dev DB.

## Verification

| Command                                                                             | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/ai`                                  | Pass — 24 files / 209 tests (incl. `ai-call-retention.service.test.ts` 14, `ai-call-retention-config.test.ts` 4, repository retention SQL tests 4, partition-naming validation)                                                                                                                                                                                                                                                                                               |
| `npm run test:full --workspace=@mandarin/backend`                                   | Pass — 163 files / 1672 tests                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `npm run typecheck --workspace=@mandarin/backend`                                   | Pass — 0 errors                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `npm run check:module-boundaries`                                                   | Pass — 0 violations, naming guard clean                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `npm run lint`                                                                      | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `npm run build`                                                                     | Pass — all workspaces built                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `npm run check:doc-links`                                                           | Pass — 127 current / 127 baseline · 0 new · 0 stale                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `npm run format:check:changed`                                                      | Pass — 14 changed files vs HEAD, 13 checked (1 skipped: `.env.example`), every checked file formatted                                                                                                                                                                                                                                                                                                                                                                         |
| Scratch DB `scratch_epic34_retention` (separate `DATABASE_URL`, dropped afterwards) | Pass — `npx prisma migrate deploy` applied all 42 migrations; `runRetention(2026-12-18T10:00Z)` scrubbed `AICallLog_2026_05` (`promptText`/`responseText` → NULL, `payloadScrubbed = true`), dropped `AICallLog_2024_11` (`to_regclass` null, row count 0), skipped `AICallLog_2026_12`/`AICallLog_2027_01`, left the current-partition row intact; second run idempotent (no scrub/drop). Scratch DB dropped; shared dev DB unchanged (42 migrations found, same 4 pending). |

### Scratch-DB transcript (measured 2026-12-18, scratch DB only)

```
created scratch_epic34_retention (same Neon server, separate DATABASE_URL; shared dev DB untouched)
cd apps/backend && DATABASE_URL=<scratch> npx prisma migrate deploy → All migrations have been successfully applied.
runRetention(2026-12-18T10:00:00Z):
  database: scratch_epic34_retention
  partitionsBefore: [AICallLog_2024_11, AICallLog_2026_05, AICallLog_2026_12, AICallLog_2027_01]
  firstRun:  scrubbed [AICallLog_2026_05], dropped [AICallLog_2024_11],
             skippedCurrentOrNext [AICallLog_2026_12, AICallLog_2027_01]
  secondRun: scrubbed [], dropped [], skippedCurrentOrNext [AICallLog_2026_12, AICallLog_2027_01]
  partitionsAfter: [AICallLog_2026_05, AICallLog_2026_12, AICallLog_2027_01]
  rows: scratch-scrub → promptText null, responseText null, payloadScrubbed true;
        scratch-current → promptText "keep prompt", responseText "keep response", payloadScrubbed false
  droppedPartitionRelation: null; droppedRowCount: 0
DROP DATABASE scratch_epic34_retention → dropped; dev DB migrate status unchanged (same 4 pending)
```

## Status

- Commits: `AICallRetentionService` — `onModuleInit` ensures the current + next UTC month partitions
  (failures logged/swallowed) and starts the daily in-process timer (`AI_CALL_RETENTION_INTERVAL_MS`,
  default 86400000, clamp ≥ 60000, `unref()`'d, cleared in `onModuleDestroy`);
  `runRetention(now)` lists `AICallLog_YYYY_MM` partitions, never touches the current/next month,
  drops partitions whose **end** ≤ now − `ai.retention.aggregateMonths` (24) via
  `DROP TABLE IF EXISTS` after the name regex, and scrubs partitions whose end ≤ now −
  `ai.retention.fullPayloadMonths` (6) with the idempotent `UPDATE` over the partition's whole range
  (`payloadScrubbed = false` guard, no boundary delete); whole partitions only; `ai.retention.enabled`
  off → dry-run log line with candidate names and no DDL/DML; invalid/empty month flags fall back to
  6/24; DB errors logged and the timer continues; repository helpers `listMonthPartitions`
  (`pg_inherits`/`pg_class`), `scrubPayload`, `dropPartition` + `assertValidAICallLogPartitionName` in
  `partition-naming.ts`; `AiModule` provides/exports the service; `AI_CALL_RETENTION_INTERVAL_MS`
  documented in `.env.example`, `shared/config` and `docs/api/env.md`; tests cover selection/boundary,
  never-current/next, kill-switch dry run, default months, idempotent second run, DB errors, no
  partitions, fake-timer lifecycle/clamp/unref/destroy, repository SQL strings and partition-name
  regex; scratch-DB drop/scrub proof executed and recorded above.
- Deviations: scrubbing is counted as `scrubbed` only when `scrubPayload` reports affected rows > 0
  (second run reports `[]`), while the SQL `payloadScrubbed = false` guard is the actual idempotency;
  a partition qualifies for drop without a preceding scrub (drop wins when both cutoffs match);
  `result.skippedCurrentOrNext` also lists any future-month partitions (conservative).
- Not done / limitations: the scratch-DB drop evidence is recorded here for the 34-12 verification
  artifact to reference; a cron/ops runner remains out of scope (the timer is in-process, `unref()`'d).
