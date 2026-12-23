---
purpose: "Story 47-G5 - observed run of the telemetry read-adapter integration test against a disposable database (gap: no disposable test database)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 47-G5: Telemetry integration test observed run

**Status:** planned

## Requirement

**As a** platform owner, **I want** the telemetry read-adapter integration test observed against a disposable database, **so that** the 47 read path is proven on a database the owner controls.

The test is `apps/backend/tests/integration/telemetry-read-adapters.test.ts`. It reads `DATABASE_URL` through `getDatabaseUrl()`. The 47 close record reports 8 of 8 passing on the dev branch database (owner-reported). That run does not satisfy this story, because the plan forbids integration runs on the shared dev database.

### Acceptance criteria

- [ ] The test runs against the disposable `DATABASE_URL` and the observed result (count of passing tests and skips) is recorded.
- [ ] The run is not against the shared dev database.

### Rules

- Integration tests run against the disposable database only.

## Verification

| Command                                                                                                                 | Result                  |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `npx vitest run --config vitest.integration.config.ts tests/integration/telemetry-read-adapters.test.ts` (apps/backend) | planned (disposable DB) |

## Status

- Commits: none yet.
- Not done / limitations: planned. Needs the owner's disposable `DATABASE_URL`.
