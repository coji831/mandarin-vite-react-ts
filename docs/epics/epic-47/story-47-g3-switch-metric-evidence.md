---
purpose: "Story 47-G3 - switch metric on real PathTransitionEvent rows, after re-running the epic 41 AC9 and AC10 evidence (carry-forward c)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 47-G3: Switch metric real-row evidence

**Status:** planned

## Requirement

**As a** platform owner, **I want** the switch adoption metric computed on real transition rows, **so that** the bridge's value is data and not a fixture.

The writer exists: `tx.pathTransitionEvent.create` in `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186`, inside the bridge confirm transaction. Epic 41 is `completed` (`docs/planning/epics/epic-41.md`; `docs/epics/epic-41/README.md`), with AC9 and AC10 evidenced by `apps/backend/src/modules/bridge/services/__tests__/verification-41-9.test.ts` (describe "AC9: persistence row counts and replay").

The read path is `TelemetryReadRepository.listPathTransitions` (`apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts:201`).

### Acceptance criteria

- [ ] Step 1 (41 reconciliation): the 41-9 suite is re-run and its AC9 and AC10 results are recorded here. Epic 41 stays `completed` unless the re-run fails, in which case 41 is reopened and this is recorded.
- [ ] The switch adoption metric is computed on real `PathTransitionEvent` rows on the disposable database.
- [ ] The fixture-only label is removed from the 47 switch metric once the real-row run passes.

### Rules

- Integration tests run against the disposable `DATABASE_URL` only.

## Verification

| Command                                                                                         | Result                  |
| ----------------------------------------------------------------------------------------------- | ----------------------- |
| `npx vitest run src/modules/bridge/services/__tests__/verification-41-9.test.ts` (apps/backend) | planned                 |
| `npm run test:integration --workspace=@mandarin/backend`                                        | planned (disposable DB) |

## Status

- Commits: none yet.
- Not done / limitations: planned. Needs the owner's disposable `DATABASE_URL`.
