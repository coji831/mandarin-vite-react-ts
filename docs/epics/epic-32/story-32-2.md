---
purpose: "Story 32-2 — ActivityEvent Prisma model + hand-written ADDITIVE monthly range-partitioned migration + schema/migration assertion test"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 32-2: `ActivityEvent` Model & Partitioned Additive Migration

**Status:** completed

## Requirement

**As a** backend engineer, **I want** `model ActivityEvent` and one hand-written additive migration
that creates a monthly range-partitioned parent table with a composite PK and the two indexes, **so
that** the log stores server-anchored rows and retention can drop whole partitions later.

### Acceptance criteria

- [x] `apps/backend/prisma/schema.prisma` adds `model ActivityEvent` with exactly `id`
      (`String @default(uuid())` — no `@id` attribute; a model cannot carry both `@id` and `@@id`),
      `type String`, `userId String`, `payload Json`, `createdAt DateTime @default(now())`;
      `@@id([id, createdAt])`, `@@index([type, createdAt])`, `@@index([userId, createdAt])`; no
      `@@map` (the table name defaults to the model name `ActivityEvent`) and no relation/FK to
      `User`. _Verify: assertion test `modelBody()` regex (mirror `tone-gate-attempt-migration.test.ts`)._
- [x] `apps/backend/prisma/migrations/20261217130000_add_activity_event/migration.sql` (timestamp
      fixed at write time, after any pending migration): header
      `-- Reviewed migration (Epic 32 / Story 32-2): ADDITIVE-ONLY.`,
      `CREATE TABLE "ActivityEvent" (…) PARTITION BY RANGE ("createdAt")`, composite
      `PRIMARY KEY ("id", "createdAt")`, `DEFAULT CURRENT_TIMESTAMP` on `"createdAt"`, monthly
      partitions `"ActivityEvent_YYYY_MM"` for the migration month and the next,
      `CREATE INDEX "ActivityEvent_type_createdAt_idx"` and
      `"ActivityEvent_userId_createdAt_idx"`, commented reversal (`DROP TABLE "ActivityEvent";`).
      _Verify: `activity-event-migration.test.ts`._
- [x] Assertion test: every statement is `CREATE` (no
      `ALTER|DROP|DELETE|UPDATE|TRUNCATE|RENAME|REFERENCES`), `PARTITION BY RANGE ("createdAt")`
      present, partition bounds `FOR VALUES FROM / TO` match the names, reversal block commented.
      No non-test source touches `prisma.activityEvent` yet.

### Rules

- `prisma migrate dev` is unusable in this repo; hand-write the SQL. Never run `prisma migrate reset`.
- Do not assume applying the pending `20261217120000_add_tone_gate_attempt` or this migration to the
  shared dev DB; the scratch-DB proof is 32-7.
- Partition key must be in the PK (Postgres requirement); `createdAt` default is the DB
  `CURRENT_TIMESTAMP` (server-time anchor, T16). No FK to `User`. GIN index is not v1.

## Verification

| Command                                                                                             | Result                                  |
| --------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `cd apps/backend && npx vitest run src/modules/activity/__tests__/activity-event-migration.test.ts` | passed (part of 2 files / 23 tests)     |
| `cd apps/backend && npx vitest run src/modules/activity`                                            | 2 files passed, 23 tests passed         |
| `cd apps/backend && npx prisma validate`                                                            | schema valid                            |
| `cd apps/backend && npx prisma generate`                                                            | Prisma Client v7.8.0 generated (497 ms) |
| `npm run typecheck --workspace=@mandarin/backend`                                                   | passed (exit 0)                         |
| `npm run lint --workspace=@mandarin/backend`                                                        | passed (exit 0)                         |
| `npx prettier --write` + `--check` on touched files                                                 | passed (formatted)                      |

## Status

- Commits: `feat(story-32-2): add partitioned activity event migration`
- Not done / limitations: repository + write path in 32-3; partition ensure/purge in 32-4; scratch-DB reversal proof in 32-7.
