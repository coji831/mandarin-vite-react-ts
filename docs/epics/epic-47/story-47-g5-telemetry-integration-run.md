---
purpose: "Story 47-G5 - observed run of the telemetry read-adapter integration test against a disposable database (gap: no disposable test database)"
status: completed
last-verified: 2026-12-22
type: story
---

# Story 47-G5: Telemetry integration test observed run

**Status:** completed

## Requirement

**As a** platform owner, **I want** the telemetry read-adapter integration test observed against a disposable database, **so that** the 47 read path is proven on a database the owner controls.

The test is `apps/backend/tests/integration/telemetry-read-adapters.test.ts`. It reads `TEST_DATABASE_URL` through `getDatabaseUrl()`, and `tests/setup.ts` copies it into `DATABASE_URL` for the run. The disposable database is the Neon `test` branch. The 47 close record reports 8 of 8 passing on the dev branch database (owner-reported). That run does not satisfy this story, because the plan forbids integration runs on the shared dev database.

### Acceptance criteria

- [x] The test runs against the disposable `DATABASE_URL` and the observed result (count of passing tests and skips) is recorded. Observed 2026-12-22: 8 passed, 0 skipped (telemetry read adapters); 17 passed, 0 skipped (auth parity).
- [x] The run is not against the shared dev database. The integration setup copies `TEST_DATABASE_URL` into `DATABASE_URL` and refuses when the two are equal, so the run used the Neon test branch.

### Rules

- Integration tests run against the disposable database only.

## Verification

| Command                                                                                                                 | Result                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `npx vitest run --config vitest.integration.config.ts tests/integration/telemetry-read-adapters.test.ts` (apps/backend) | `Test Files 1 passed (1)`, `Tests 8 passed (8)`, 0 skipped (run 2026-12-22 on the Neon test branch)   |
| `npx vitest run --config vitest.integration.config.ts tests/integration/nest/auth-parity.test.ts` (apps/backend)        | `Test Files 1 passed (1)`, `Tests 17 passed (17)`, 0 skipped (run 2026-12-22 on the Neon test branch) |

The stderr lines in the auth-parity run are the logged API error responses for the suite's negative-path cases (missing fields, invalid credentials, expired refresh token). They are expected and are not failures.

## Status

- Commits: the 47-G5 commit (`test(epic-47): re-run telemetry read adapters on the test branch`) records the observed counts.
- Landed: the observed run on the test branch, 8 of 8 and 17 of 17, with zero skips. No test code changed.
- Not done / limitations: none in scope.
