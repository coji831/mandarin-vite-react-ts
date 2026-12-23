---
purpose: "Story 48-2 - route-matrix test (every admin route rejects a Learner token; deny-by-default) and the AuditLog model for admin writes"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-2: Route-matrix test and AuditLog

**Status:** planned

## Requirement

**As a** platform owner, **I want** every admin route to be deny-by-default and tested against a Learner token, and every admin write to leave an audit row, **so that** RBAC is proven by a test and not by reading code.

Today the only `/v1/admin/*` entry in `ROUTE_PATTERNS` is `adminTelemetryKpis` (`packages/shared-constants/src/index.js:58`). The curriculum and flag routes named in the binding text do not exist yet. `AuditLog` is not in `apps/backend/prisma/schema.prisma`.

### Acceptance criteria

- [ ] A route-matrix test lists each admin route and asserts a Learner token gets 403 and an admin token cannot mutate personal study state.
- [ ] Admin routes are deny-by-default: a route without an explicit admin guard fails the matrix.
- [ ] `AuditLog` (who, when, what) is written for every admin write: curriculum edit, carryover-weight change, flag toggle.
- [ ] The story records whether the curriculum and flag routes are created here or the matrix covers only the routes that exist.

### Rules

- The matrix runs on the existing `GET /v1/admin/telemetry/kpis` route from day one.
- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Verification

| Command                                                  | Result                  |
| -------------------------------------------------------- | ----------------------- |
| `npm run test:full --workspace=@mandarin/backend`        | planned                 |
| `npm run test:integration --workspace=@mandarin/backend` | planned (disposable DB) |

## Status

- Commits: none yet.
- Not done / limitations: planned. Needs 48-1 for the role the guard reads.
