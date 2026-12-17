---
purpose: "Story 32-4 — ActivityRetentionService: monthly partition ensure at bootstrap + TTL hard-delete (ACTIVITY_EVENT_TTL_MONTHS default 24, range 12–24), explicit-invocation only, no destructive default run"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 32-4: Retention — Partition Ensure, TTL Config & `ActivityRetentionService`

**Status:** completed

## Requirement

**As a** backend engineer, **I want** monthly partitions kept ahead and a config-tunable TTL
hard-delete defaulting to 24 months, **so that** the log stays within the T12 ceiling with no
destructive default run.

### Acceptance criteria

- [x] `config.activity.eventTtlMonths` reads `ACTIVITY_EVENT_TTL_MONTHS` (default `24`; integer
      12–24; invalid/out-of-range → `24` + warn); `.env.example` documents it. _Verify: config tests._
- [x] `ActivityRetentionService.ensureUpcomingPartitions(now)` creates (idempotent
      `CREATE TABLE IF NOT EXISTS "ActivityEvent_YYYY_MM" PARTITION OF "ActivityEvent"`
      `FOR VALUES FROM … TO …`) the current and next UTC month through `ActivityEventRepository`;
      runs at module init and logs-and-continues on failure (never crashes boot). _Verify:
      fake-repository SQL recorder test, idempotence test._
- [x] `ActivityRetentionService.purgeExpired(now)` computes `cutoff = now − eventTtlMonths` months;
      drops month partitions whose range end ≤ cutoff; deletes rows `< cutoff` from the single
      boundary (straddling) partition; returns `{ droppedPartitions, deletedRows }`. Not invoked at
      bootstrap and no timer/cron registered — explicit invocation only. _Verify: tests assert drops
      only fully-expired partitions, boundary delete bounded, no boot path calls purge._
- [x] `ActivityRetentionService` exported from `ActivityModule`. _Verify: DI test._

### Rules

- `ACTIVITY_EVENT_TTL_MONTHS` is the only new env var; default 24 (owner-only default, T12 ceiling).
- No destructive default run: no `setInterval`, no bootstrap purge; scheduled trigger deferred to
  epic 33.
- All partition DDL/DML lives in `ActivityEventRepository` (sole file touching the table) so the
  32-3 sole-writer guard stays a one-file assertion; identifiers derive only from validated
  `YYYY_MM` values.

## Verification

| Command                                                                                          | Result                      |
| ------------------------------------------------------------------------------------------------ | --------------------------- |
| `cd apps/backend && npx vitest run src/modules/activity`                                         | 10 files passed, 77 tests   |
| `npm run typecheck --workspace=@mandarin/backend`                                                | passed (exit 0)             |
| `npm run lint --workspace=@mandarin/backend`                                                     | passed (exit 0, 0 warnings) |
| `npm run check:module-boundaries`                                                                | passed (exit 0)             |
| `cd apps/backend && npx vitest run src/modules/activity/__tests__/activity-event-writer.test.ts` | 1 file passed, 2 tests      |
| `npx prettier --write` + `--check` on touched TS files                                           | passed (formatted)          |

## Status

- Commits: `feat(story-32-4): add activity event retention and partitions`
- Not done / limitations: scheduled retention trigger -> epic 33. `ACTIVITY_EVENT_TTL_MONTHS`
  unset/empty defaults silently to 24; invalid or out-of-range values warn and fall back to 24.
