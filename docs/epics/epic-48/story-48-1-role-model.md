---
purpose: "Story 48-1 - role model: User.role (ADMIN | LEARNER) backfilled from isAdmin; route guards read role"
status: in-progress
last-verified: 2026-12-23
type: story
---

# Story 48-1: Role model

**Status:** in-progress

## Requirement

**As a** platform owner, **I want** `User.role` to be the source of truth for admin access, **so that** route guards stop depending on the interim `isAdmin` flag.

`User.isAdmin` (`apps/backend/prisma/schema.prisma:14`, migration `20261222140000_add_user_is_admin`) is the interim flag. No `role` column exists in the tree today (checked 2026-12-22).

### Acceptance criteria

- [x] `User.role` (`ADMIN` | `LEARNER`) exists; role `ADMIN` maps to `isAdmin` true. (Evidence: `user-role-backfill.test.ts`, 3 passed, 0 skipped, 2026-12-23.)
- [x] The first migration of 48 backfills `role` from `isAdmin` for every existing row. (Evidence: `user-role-backfill.test.ts`, backfill case, 3 passed, 0 skipped, 2026-12-23.)
- [ ] The admin guard (`apps/backend/src/nest/guards/admin.guard.ts`) reads `role`.
- [ ] `isAdmin` is removed only after the guards read `role`, in a later change recorded in this story.

### Rules

- Migrations go through the Prisma protocol (`db:generate`, then `db:migrate`); no hand-edited migration SQL.
- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Verification

Run from `apps/backend` unless noted. Output is quoted from the run; no connection value is printed.

| Command                                                                                                                                                                                           | Result                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx prisma migrate diff --from-schema <HEAD schema> --to-schema prisma/schema.prisma --script` (no DB connection)                                                                                | `CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'LEARNER');` and `ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'LEARNER';`. Additive only, no drop.                                                                                                    |
| `npm run db:test:migrate`                                                                                                                                                                         | `Applying migration 20261223120000_add_user_role` then `All migrations have been successfully applied.` (test branch only; the script refuses the shared DB).                                                                                                        |
| `npm run typecheck`                                                                                                                                                                               | pass, no errors                                                                                                                                                                                                                                                      |
| `npm run typecheck:scripts`                                                                                                                                                                       | pass, exit 0                                                                                                                                                                                                                                                         |
| `npx eslint` on the 10 changed files                                                                                                                                                              | 0 errors, 1 warning: `tests/integration/user-role-backfill.test.ts` is outside the eslint config ("File ignored because no matching configuration was supplied"). Same as the other `tests/integration` files.                                                       |
| `npx vitest run` on the 8 changed unit files (jwt-admin-claim, JwtService, admin-guard, AuthService.role, AuthService, telemetry-kpi.controller, optional-auth-coverage, require-tone-gate.guard) | `Test Files 8 passed (8)`, `Tests 91 passed (91)`                                                                                                                                                                                                                    |
| `npx vitest run` (full backend unit suite, `test:full` equivalent)                                                                                                                                | `Test Files 329 passed (329)`, `Tests 3376 passed (3376)`                                                                                                                                                                                                            |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/user-role-backfill.test.ts`                                                                          | Superseded by the next row. Earlier run skipped on the Neon quota (`Raw query failed. Code: 53000`); the quota is now restored.                                                                                                                                      |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration -- tests/integration/user-role-backfill.test.ts`                                                                                                   | `Test Files 1 passed (1)`, `Tests 3 passed (3)`, 0 skipped, exit 0 (2026-12-23). Cases: default `LEARNER` for a row created without a role; backfill `ADMIN`/`LEARNER` from `isAdmin` and correction of a stale role; `role` equals `isAdmin` on every existing row. |
| `npm run format:check` (repo root)                                                                                                                                                                | `All matched files use Prettier code style!`                                                                                                                                                                                                                         |

## Status

- Commits: see `git log` for `feat(epic-48): add User.role and derive admin guard from it`.
- Landed: `UserRole` enum and `User.role` (default `LEARNER`) in `prisma/schema.prisma`; migration `20261223120000_add_user_role` (DDL from `prisma migrate diff`, plus one hand-written backfill `UPDATE` because Prisma's diff cannot emit a data step; precedent: `20261213225000_add_srs_skill_dimension`); the access token carries `role` and derives `isAdmin` from it (`JwtService`); `AuthService` mints and refreshes from `role` and strips `role` from response bodies; `AdminGuard` allows only `role === "ADMIN"`.
- AC status:
  - AC1 (`role` exists, ADMIN maps to isAdmin true): ticked. Database-level evidence: `user-role-backfill.test.ts` passes (3/3, 0 skipped) against the test branch.
  - AC2 (migration backfills `role` from `isAdmin`): ticked. Database-level evidence: the backfill case of `user-role-backfill.test.ts` passes (0 skipped).
  - AC3 (admin guard reads `role`): **left unticked.** Evidence is unit-only (`admin-guard.test.ts`, telemetry KPI controller tests); no integration or DB evidence was run for it, and the close rule requires integration or DB evidence.
  - AC4 (`isAdmin` removed only after the guards read `role`): deferred by design. Guards now read `role`, so removal is a later change that must be recorded here. Not done in this change.
  - Story stays `in-progress`: AC3 is unticked and AC4 is open by design.
- Limitations and carry-overs:
  - The Neon quota that blocked integration evidence is restored; the integration run above was executed against the test branch only, not the dev database.
  - `isAdmin` has no write path in `src/`; it is set outside the app. Until it is removed, an operator who flips `isAdmin` must also set `role` (or the two drift). The backfill only covers rows that exist at migration time.
  - Access tokens minted before this change carry no `role` claim and are refused by `AdminGuard` until refresh (15 minute expiry).
  - Depends on nothing in 47 or 45.
