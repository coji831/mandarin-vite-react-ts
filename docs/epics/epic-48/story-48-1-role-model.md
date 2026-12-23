---
purpose: "Story 48-1 - role model: User.role (ADMIN | LEARNER) backfilled from isAdmin; route guards read role"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-1: Role model

**Status:** planned

## Requirement

**As a** platform owner, **I want** `User.role` to be the source of truth for admin access, **so that** route guards stop depending on the interim `isAdmin` flag.

`User.isAdmin` (`apps/backend/prisma/schema.prisma:14`, migration `20261222140000_add_user_is_admin`) is the interim flag. No `role` column exists in the tree today (checked 2026-12-22).

### Acceptance criteria

- [ ] `User.role` (`ADMIN` | `LEARNER`) exists; role `ADMIN` maps to `isAdmin` true.
- [ ] The first migration of 48 backfills `role` from `isAdmin` for every existing row.
- [ ] The admin guard (`apps/backend/src/nest/guards/admin.guard.ts`) reads `role`.
- [ ] `isAdmin` is removed only after the guards read `role`, in a later change recorded in this story.

### Rules

- Migrations go through the Prisma protocol (`db:generate`, then `db:migrate`); no hand-edited migration SQL.
- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Verification

| Command                                                  | Result                  |
| -------------------------------------------------------- | ----------------------- |
| `npm run test:full --workspace=@mandarin/backend`        | planned                 |
| `npm run test:integration --workspace=@mandarin/backend` | planned (disposable DB) |

## Status

- Commits: none yet.
- Not done / limitations: planned. Depends on nothing in 47 or 45.
