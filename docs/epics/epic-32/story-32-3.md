---
purpose: "Story 32-3 — sole-touching ActivityEventRepository + ActivityService non-blocking single write path (strict Zod, recursive no-PII, drain) + ActivityModule wired in app.module + sole-writer guard"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 32-3: Single Write Path — Repository, `ActivityService`, Module & Sole-Writer Guard

**Status:** completed

## Requirement

**As a** backend engineer, **I want** `ActivityEventRepository` to be the only file touching
`prisma.activityEvent` and `ActivityService.record(userId, event)` to validate, write fire-and-forget
and never throw, **so that** telemetry can never slow or fail a request and no other module writes the
table.

### Acceptance criteria

- [x] `apps/backend/src/modules/activity/repositories/ActivityEventRepository.ts` —
      `insert(userId, event)` calls `prisma.activityEvent.create({ data: { type, userId, payload } })`
      leaving `createdAt` to the DB default (application never sets it). _Verify: sole-writer guard
      `activity-event-writer.test.ts` (mirrors `tone-gate-pass-writer.test.ts`): production files
      containing `prisma.activityEvent` equal exactly the repository path._
- [x] `ActivityService.record(userId: string, event: ActivityEventInput): void` — synchronous; drops
      and warns on empty/absent `userId` or failed validation; parses the payload through the strict
      schema before the insert; catches and logs write errors (`createLogger("activity")`); returns
      `void`; `drain(): Promise<void>` awaits all in-flight inserts. _Verify: unit tests with an
      invalid event, an empty `userId`, a rejecting repository and a delayed repository (caller
      returns before the write resolves; `record` never throws; `drain` does not rethrow)._
- [x] Recursive no-PII key rejection (denylist match at any depth, objects and arrays; normalized
      key; `sessionId` passes) integrated into the parse. _Verify: nested-object and array cases in
      `activity-event-pii.test.ts` (plus the existing `activity-event-schema.test.ts`)._
- [x] `ActivityModule` (Nest, `useFactory` providers, no controllers) exports `ActivityService`;
      imported in `apps/backend/src/nest/app.module.ts`. _Verify: module DI test + `app.module`
      import check (`activity.module.test.ts`)._

### Rules

- Only `ActivityService.record` is the public write entry; `ActivityEventRepository` is injected
  inside the activity module only (no cross-module import — asserted by the guard test).
- The parsed event is what reaches Prisma, never the raw input (unknown keys/PII cannot be written).
- No `await` in `record`, no promise returned; no failure propagation. `createdAt` never set in code.
- `record(userId: string, …)` is non-nullable — do not add optional-`userId` signatures that would
  need `optional-auth-coverage.test.ts` inventory rows.
- No production caller of `record` in this story (wiring is 32-5). No route, no OpenAPI change.

## Verification

| Command                                                                                                                                                    | Result                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `cd apps/backend && npx vitest run src/modules/activity`                                                                                                   | 7 files passed, 50 tests passed |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                          | passed (exit 0)                 |
| `npm run lint --workspace=@mandarin/backend`                                                                                                               | passed (exit 0, 0 warnings)     |
| `npm run check:module-boundaries`                                                                                                                          | passed (exit 0)                 |
| `cd apps/backend && npx vitest run src/nest/guards/__tests__/optional-auth-coverage.test.ts src/modules/tone-gate/__tests__/tone-gate-pass-writer.test.ts` | 2 files passed, 12 tests passed |
| `npx prettier --write` + `--check` on touched files                                                                                                        | passed (formatted)              |

## Status

- Commits: `feat(story-32-3): add activity event single write path`
- Not done / limitations: retention/partition ensure in 32-4; closed-epic callers in 32-5; 8 taxonomy-only schemas in 32-6. PII key matching is normalized-suffix based (equals or ends with a denylisted token) so `user_email`/`pass-word` reject while `responseMs` passes.
