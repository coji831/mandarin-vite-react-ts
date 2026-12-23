---
purpose: "Story 47-3: read-only repository methods over ActivityEvent and PathTransitionEvent that exclude guest rows, with integration tests on fixtures."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-3: Read adapters over ActivityEvent and PathTransitionEvent

**Status:** completed

## Requirement

**As a** metrics module, **I want** read-only repository methods over the activity log, **so that** every KPI reads one substrate and guest rows never enter a number.

`ActivityEvent` and `PathTransitionEvent` are Prisma models; the adapters only read.

### Acceptance criteria

- [x] Read-only repository methods over `ActivityEvent` and `PathTransitionEvent` exist; no write method is added.
- [x] Guest rows are excluded from every read (AC3, T12).
- [x] Integration tests on fixtures cover each method.

### Rules

- No new event type, no new write route (clause 7).

### Implementation notes

- `TelemetryReadRepository` (`apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts`) exposes two reads: `listActivityEvents` (optional `userId`, optional `types`, required half-open window on `createdAt`) and `listPathTransitions` (optional `userId`, half-open window on `triggered_at`).
- Guest exclusion: a guest is identified by a server-derived 16-hex key (`resolveAIGuestKey`), not by a `User.id`, and no guest row exists without consent. Every read therefore joins to `"User"` and keeps only rows whose `userId` / `user_id` is a registered user. This is the enforcement point for AC3; it is asserted in the integration test and in the unit SQL-shape tests.
- Type allow-list: `types` is checked against `ACTIVITY_EVENT_TYPES` at runtime. `track_preference_selected` and `track_switch_intent` are rejected before any query.
- Read only: every statement is a `SELECT`; a unit test asserts no write verb appears in generated SQL.
- No route, no Nest module (story 47-9 owns the wiring). The telemetry barrel exports the repository and its types.
- PathTransitionEvent: no committed writer exists yet (epic 41 gap). The adapter is read-only and is tested on fixture rows only. Story 47-5 stays fixture-only until epic 41 ships a writer.

## Verification

| Command                                                                                                                                                               | Result                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/telemetry src/modules/activity` (apps/backend)                                                                                            | 18 files, 144 tests passed (includes the 47-2 withdrawn-name assertion, which the comments in the adapter had to respect)                                                                                                                     |
| `npx vitest run --config vitest.integration.config.ts tests/integration/telemetry-read-adapters.test.ts` (apps/backend, against `DATABASE_URL` (disposable database)) | 8 tests passed on fixture rows: guest exclusion, guest-key direct read empty, half-open window, type filter, empty type list, withdrawn-name rejection, PathTransitionEvent registered-only read, guest PathTransitionEvent direct read empty |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                                     | exit 0                                                                                                                                                                                                                                        |
| `npm run format:check`                                                                                                                                                | All matched files use Prettier code style                                                                                                                                                                                                     |
| `npx prettier --check apps/backend/src/modules/telemetry apps/backend/tests/integration/telemetry-read-adapters.test.ts`                                              | All matched files use Prettier code style                                                                                                                                                                                                     |
| `npm run lint`                                                                                                                                                        | 0 errors, 32 warnings (pre-existing, none in touched files)                                                                                                                                                                                   |
| `npm run lint:css --workspace=@mandarin/frontend`                                                                                                                     | 0 errors, 6 warnings (pre-existing, no stylesheet touched)                                                                                                                                                                                    |
| `npm run build`                                                                                                                                                       | exit 0, no TS errors                                                                                                                                                                                                                          |
| `npm test` (changed scope)                                                                                                                                            | 1 file, 16 tests passed                                                                                                                                                                                                                       |
| `npm run check:commit-message`                                                                                                                                        | 0 findings; the subject is 71 characters, so the 72-character limit holds                                                                                                                                                                     |

Correction (2026-12-22, test database): the integration row above reads `TEST_DATABASE_URL` (the Neon `test` branch, copied into `DATABASE_URL` by `tests/setup.ts`), not `DATABASE_URL`. The partition note below was written against the database the run used at the time.

Test-database note: the integration file issues an idempotent `CREATE TABLE IF NOT EXISTS "ActivityEvent_2026_01" PARTITION OF "ActivityEvent"` in `beforeAll`, because `ActivityEvent` is range-partitioned by month and the test database had no January 2026 partition. It is the same DDL `ActivityEventRepository.ensureMonthPartition` issues. The partition is left in place; rows the test writes are deleted in `afterAll`.

## Status

- Commits: the story commit `feat(epic-47): read adapters over activity and transition events (47-3)`; the SHA is derived by `npm run epic:close`.
- Not done / limitations:
  - `PathTransitionEvent` has no committed writer (epic 41). The adapter is tested on fixture rows only; no production data exists to read yet.
  - Registered-only is enforced by a `User` existence join, not by a deleted-user filter: a soft-deleted user (`deletedAt` set) still counts as registered for these reads. Retention and deletion policy for deleted users is not decided in epic 47.
  - No Nest module or route; story 47-9 owns the wiring.
