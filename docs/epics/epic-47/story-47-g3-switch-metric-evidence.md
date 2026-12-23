---
purpose: "Story 47-G3 - switch metric on real PathTransitionEvent rows, after re-running the epic 41 AC9 and AC10 evidence (carry-forward c)"
status: in-progress
last-verified: 2026-12-22
type: story
---

# Story 47-G3: Switch metric real-row evidence

**Status:** in-progress: step 1 re-run recorded; the real-row bridge-confirm check is not yet evidenced

## Requirement

**As a** platform owner, **I want** the switch adoption metric computed on real transition rows, **so that** the bridge's value is data and not a fixture.

The writer exists: `tx.pathTransitionEvent.create` in `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186`, inside the bridge confirm transaction. Epic 41 is `completed` (`docs/planning/epics/epic-41.md`; `docs/epics/epic-41/README.md`), with AC9 and AC10 evidenced by `apps/backend/src/modules/bridge/services/__tests__/verification-41-9.test.ts` (describe "AC9: persistence row counts and replay").

The read path is `TelemetryReadRepository.listPathTransitions` (`apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts:201`).

### Acceptance criteria

- [x] Step 1 (41 reconciliation): the 41-9 suite is re-run and its AC9 and AC10 results are recorded here. The suite passes 12 of 12 (describe "AC9: persistence row counts and replay" and "AC10" cases included). It runs against an in-memory store, not the database. Epic 41 stays `completed`: the re-run did not fail.
- [ ] The switch adoption metric is computed on real `PathTransitionEvent` rows on the disposable database. Not yet evidenced: the read-path test (below) seeds `PathTransitionEvent` rows directly with `createMany`, and no test on the test branch writes a row through a bridge confirm and reads it back. The read path itself is verified against real rows (8 of 8).
- [ ] The fixture-only label is removed from the 47 switch metric once the real-row run passes. Not done: it depends on the criterion above.

### Rules

- Integration tests run against the disposable `DATABASE_URL` only.

## Verification

| Command                                                                                                                                                           | Result                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run --config vitest.integration.config.ts src/modules/bridge/services/__tests__/verification-41-9.test.ts` (apps/backend)                             | exit 1: `No test files found, exiting with code 1`. The integration config includes only `tests/integration/**/*.test.ts`; the 41-9 suite is a unit suite. A config mismatch, not a regression. |
| `npx vitest run src/modules/bridge/services/__tests__/verification-41-9.test.ts` (apps/backend, default config)                                                   | exit 0: `Test Files 1 passed (1)`, `Tests 12 passed (12)`. In-memory store; no database.                                                                                                        |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/telemetry-read-adapters.test.ts` (apps/backend, `TEST_DATABASE_URL`) | exit 0: `Test Files 1 passed (1)`, `Tests 8 passed (8)`, including `reads PathTransitionEvent rows for registered learners only`. Rows are seeded by `createMany`, not by a bridge confirm.     |
| `npm run test:integration --workspace=@mandarin/backend`                                                                                                          | not run in this step (runs the whole integration suite).                                                                                                                                        |

## Status

- Commits: `test(epic-47): verify switch metric reads real PathTransitionEvent rows` (this step, story doc only; no code changed).
- Landed: the 41-9 suite passes (12 of 12), and the real-DB read adapter passes against real `PathTransitionEvent` rows on the test branch (8 of 8).
- Not done / limitations: the story stays in-progress. No test on the test branch writes a `PathTransitionEvent` through a bridge confirm (`BridgeConfirmService` / `BridgeRepository.ts:186`) and reads the switch metric back, so AC2 and AC3 are open. The 41-9 suite cannot be the real-row evidence because it uses an in-memory store and the integration config does not include it. Closing this needs a DB-backed bridge-confirm integration test, which is new work and needs the owner's decision.
