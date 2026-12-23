---
purpose: "Story 48-2 - route-matrix test (every admin route rejects a Learner token; deny-by-default) and the AuditLog model for admin writes"
status: in-progress
last-verified: 2026-12-23
type: story
---

# Story 48-2: Route-matrix test and AuditLog

**Status:** in-progress

## Requirement

**As a** platform owner, **I want** every admin route to be deny-by-default and tested against a Learner token, and every admin write to leave an audit row, **so that** RBAC is proven by a test and not by reading code.

Today the only `/v1/admin/*` entry in `ROUTE_PATTERNS` is `adminTelemetryKpis` (`packages/shared-constants/src/index.js:58`). The curriculum and flag routes named in the binding text do not exist yet. `AuditLog` is not in `apps/backend/prisma/schema.prisma`.

### Acceptance criteria

- [ ] A route-matrix test lists each admin route and asserts a Learner token gets 403 and an admin token cannot mutate personal study state. **Partial:** the Learner 403 is evidenced for every admin route. The admin-token half is evidenced only as "no admin route is a write", not as a runtime check, because no admin write route exists yet (see Gaps).
- [x] Admin routes are deny-by-default: a route without an explicit admin guard fails the matrix.
- [ ] `AuditLog` (who, when, what) is written for every admin write: curriculum edit, carryover-weight change, flag toggle. **Gap:** the model, migration and record builder exist, but none of the three admin write routes exists, so no write path calls the builder yet.
- [x] The story records whether the curriculum and flag routes are created here or the matrix covers only the routes that exist. Decision: not created here. The matrix covers the one admin route that exists (`GET /v1/admin/telemetry/kpis`); the curriculum and flag write routes are a gap (see Gaps).

### Rules

- The matrix runs on the existing `GET /v1/admin/telemetry/kpis` route from day one.
- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Verification

| Command                                                                                                                                           | Result                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx prisma validate` (apps/backend)                                                                                                              | `The schema at prisma\schema.prisma is valid`                                                                                                                                                                                                                                                                                         |
| `npx prisma migrate diff --from-schema <HEAD schema> --to-schema prisma/schema.prisma --script`                                                   | Additive only: `CREATE TABLE "AuditLog"` plus two `CREATE INDEX`; written to `20261223150000_add_audit_log/migration.sql`. No database connection. Not applied.                                                                                                                                                                       |
| `npx vitest run tests/admin-route-matrix.test.ts`                                                                                                 | `Tests 6 passed (6)`, no database. Mutation check: removing `AdminGuard` from the telemetry route fails 2 cases (deny-by-default and Learner 403); the committed controller was restored afterwards.                                                                                                                                  |
| `npx vitest run src/modules/audit`                                                                                                                | `Tests 16 passed (16)`                                                                                                                                                                                                                                                                                                                |
| `npm run test:full --workspace=@mandarin/backend`                                                                                                 | `Test Files 336 passed (336)`, `Tests 3438 passed (3438)`                                                                                                                                                                                                                                                                             |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                 | exit 0, no errors                                                                                                                                                                                                                                                                                                                     |
| `npm run typecheck:scripts --workspace=@mandarin/backend`                                                                                         | exit 0, no errors                                                                                                                                                                                                                                                                                                                     |
| `npm run lint --workspace=@mandarin/backend` (scope: `src/modules/audit`)                                                                         | 0 errors. `tests/` is outside the eslint config (existing files too), so it is not linted.                                                                                                                                                                                                                                            |
| `npm run format:check` (root)                                                                                                                     | `All matched files use Prettier code style!`                                                                                                                                                                                                                                                                                          |
| `npm run db:test:migrate` (apps/backend)                                                                                                          | Passed 2026-12-23 (test branch only): `Applying migration 20261223150000_add_audit_log`, then `All migrations have been successfully applied.` The earlier Neon quota block (53000) is cleared.                                                                                                                                       |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend, full suite)                                                                        | `Test Files 1 failed \| 45 passed (46)`, `Tests 1 failed \| 375 passed (376)`. No integration suite exists for 48-2, so this is not evidence for 48-2. The one failure is outside this story: see 48-3 (`auth-parity.test.ts`, register 201 contract).                                                                                |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/admin-route-matrix-audit-log.test.ts` (apps/backend) | `Test Files 1 passed (1)`, `Tests 7 passed (7)`, 0 skipped, on the test branch. Covers the AuditLog column set, a `buildAuditRecord` row inserted and read back inside a rolled-back transaction, the admin inventory, deny-by-default, Learner 403 and anonymous 401 on each admin route, and no AuditLog row for a refused request. |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend, full suite, with the 48-2 suite)                                                   | `Test Files 49 passed (49)`, `Tests 393 passed (393)`, 0 failed, 0 skipped.                                                                                                                                                                                                                                                           |

### Admin route matrix (enumerated from the live app)

The matrix boots the real `AppModule`, enumerates controller routes from Nest metadata, and drives one case per admin route. The app serves 34 controllers. Admin routes found: **1**.

| Route                          | Deny-by-default (`AdminGuard` present) | Learner token -> 403 `FORBIDDEN` | Anonymous -> 401 | Read-only |
| ------------------------------ | -------------------------------------- | -------------------------------- | ---------------- | --------- |
| `GET /v1/admin/telemetry/kpis` | pass                                   | pass                             | pass             | pass      |

The reviewed inventory in `tests/admin-route-matrix.test.ts` (`ADMIN_ROUTE_INVENTORY`) pins this list, so a new `/v1/admin/*` route fails the matrix until it is reviewed. The matrix needs no database: a Learner or anonymous request is refused by the guard before any repository runs.

## Gaps

- **Admin write routes do not exist.** The curriculum edit, carryover-weight change and flag-toggle routes named in the binding text are not in the tree (`ROUTE_PATTERNS` has only `adminTelemetryKpis`; `AiFeatureFlag` says flag changes are DB or script only). Per the story rule, they are not created here. Consequence: no admin write calls `buildAuditRecord`, so AC3 is unticked, and the admin-token half of AC1 has no write route to prove against.
- **AuditLog write path.** The model, migration and pure builder (`src/modules/audit/services/build-audit-record.ts`) exist. The repository that persists a record is not built because it has no caller; it lands with the first admin write route.
- **DB-backed suite.** `tests/integration/admin-route-matrix-audit-log.test.ts` (7 tests, passing on the test branch) boots the real `AppModule` against the database. It proves the AuditLog insert through the builder path (rolled back, so no row is kept) and the Learner 403 on the admin route. It does not prove an admin write path, because no admin write route exists; the AuditLog write path still has no production caller.
- **Migration applied to the test branch** (`20261223150000_add_audit_log`, 2026-12-23). Its reversal is `DROP TABLE "AuditLog";` (hand-written, in the migration file).
- **Schema workflow deviation.** `prisma-schema-changes.md` names `prisma migrate dev`. That command connects to the database, which this story forbids, so the migration was generated with `prisma migrate diff --from-schema ... --to-schema ... --script` instead, as the 48-4 migration was.

## Status

- Commits: one commit, `feat(epic-48): add admin route matrix and audit log model`.
- Landed: `AuditLog` model in `apps/backend/prisma/schema.prisma`; migration `20261223150000_add_audit_log`; `src/modules/audit` (types, pure `buildAuditRecord`, 16 unit tests); `tests/admin-route-matrix.test.ts` (route enumeration, deny-by-default, Learner 403, anonymous 401, read-only check, 6 cases).
- Not done: AC1 admin-token half and AC3 (no admin write route exists; see Gaps). The DB-backed suite is recorded in the Verification table. No AC was ticked by the suite, because the open ACs need an admin write route, and this story stays `in-progress`.
- Depends on 48-1 for the `role` claim the guard reads; 48-1 is still `in-progress`.
