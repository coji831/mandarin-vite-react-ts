---
purpose: "Story 47-G3 - switch metric on real PathTransitionEvent rows, after re-running the epic 41 AC9 and AC10 evidence (carry-forward c); real-row check done 2026-12-25 (ENH-47-SWITCH)"
status: completed
last-verified: 2026-12-25
type: story
---

# Story 47-G3: Switch metric real-row evidence

**Status:** completed (2026-12-25). Deferred on 2026-12-22 with its two open criteria moved to ENH-47-SWITCH; both are now done.

## Requirement

**As a** platform owner, **I want** the switch adoption metric computed on real transition rows, **so that** the bridge's value is data and not a fixture.

The writer exists: `tx.pathTransitionEvent.create` in `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186`, inside the bridge confirm transaction. Epic 41 is `completed` (`docs/planning/epics/epic-41.md`; `docs/epics/epic-41/README.md`), with AC9 and AC10 evidenced by `apps/backend/src/modules/bridge/services/__tests__/verification-41-9.test.ts` (describe "AC9: persistence row counts and replay").

The read path is `TelemetryReadRepository.listPathTransitions` (`apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts:201`).

### Acceptance criteria

- [x] Step 1 (41 reconciliation): the 41-9 suite is re-run and its AC9 and AC10 results are recorded here. The suite passes 12 of 12 (describe "AC9: persistence row counts and replay" and "AC10" cases included). It runs against an in-memory store, not the database. Epic 41 stays `completed`: the re-run did not fail.
- [x] The switch adoption metric is computed on a real `PathTransitionEvent` row written by a bridge confirm on a disposable database and read back (`tests/integration/bridge-switch-metric.test.ts`, 2026-12-25).
- [x] The fixture-only label is removed from the 47 switch metric (2026-12-25).

### Rules

- Integration tests run against the disposable `TEST_DATABASE_URL` only (copied to `DATABASE_URL` by `tests/setup.ts`).

## Verification

| Command                                                                                                                                                           | Result                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run --config vitest.integration.config.ts src/modules/bridge/services/__tests__/verification-41-9.test.ts` (apps/backend)                             | exit 1: `No test files found, exiting with code 1`. The integration config includes only `tests/integration/**/*.test.ts`; the 41-9 suite is a unit suite. A config mismatch, not a regression. |
| `npx vitest run src/modules/bridge/services/__tests__/verification-41-9.test.ts` (apps/backend, default config)                                                   | exit 0: `Test Files 1 passed (1)`, `Tests 12 passed (12)`. In-memory store; no database.                                                                                                        |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/telemetry-read-adapters.test.ts` (apps/backend, `TEST_DATABASE_URL`) | exit 0: `Test Files 1 passed (1)`, `Tests 8 passed (8)`, including `reads PathTransitionEvent rows for registered learners only`. Rows are seeded by `createMany`, not by a bridge confirm.     |
| `npm run test:integration --workspace=@mandarin/backend -- --run bridge-switch-metric` (2026-12-25, local Postgres)                                               | exit 0: 1 file, 1 test passed.                                                                                                                                                                  |

## Status

- Commits: `21078447`, subject `test(epic-47): verify switch metric reads real PathTransitionEvent rows`. The subject is historical and was not rewritten; it overstates the test. The commit changed the story doc only (the step 1 re-run); no code changed.
- Landed: the 41-9 suite passes (12 of 12), and the real-DB read adapter passes 8 of 8 against `PathTransitionEvent` rows on the test branch. What the test proves: the read path (`listPathTransitions`) returns the seeded rows, with registered learners only. The rows are inserted with `createMany` in the test setup. No bridge confirm writes them, so the bridge write path is not covered.
- Moved out (owner decision, 2026-12-22): ENH-47-SWITCH carries the two open criteria and the label removal. The approved fallback is the move, not a new DB-backed bridge-confirm test in 47. The switch metric stays labelled fixture-only in the 47 README until ENH-47-SWITCH lands.
- Not done: the real-row check. Epic 47 does not depend on it: binding AC2 requires that the metric queries run on fixture events, which they do.
- Closed (2026-12-25): a bridge confirm writes the row, a replay of the same key adds none, and `computeSwitchAdoption` reads one completed switch of one. The entries above are the 2026-12-22 state.
