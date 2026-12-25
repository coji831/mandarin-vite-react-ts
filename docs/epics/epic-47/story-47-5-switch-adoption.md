---
purpose: "Story 47-5: switch adoption counted from PathTransitionEvent fixture rows; fixture-only until Epic 41 ships a writer."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-5: Switch adoption from PathTransitionEvent

> **Update 2026-12-25:** the writer exists (Epic 41 bridge confirm) and story 47-G3 checked a real row end to end. The fixture-only statements below are the state at this story's close.

**Status:** completed

## Requirement

**As an** admin, **I want** completed switches counted from `PathTransitionEvent` rows, **so that** the bridge's value is measured.

Blocked on an open question: no committed writer of `PathTransitionEvent` was found. The story is fixture-only until Epic 41 ships one.

### Acceptance criteria

- [x] Switch adoption computed from fixture `PathTransitionEvent` rows.
- [x] Test shows the computation over a fixture set with completed and incomplete switches.

### Rules

- Do not invent a writer. The model is `PathTransitionEvent` in `apps/backend/prisma/schema.prisma`.

## Verification

| Command                                             | Result                                                       |
| --------------------------------------------------- | ------------------------------------------------------------ |
| `npx vitest run apps/backend/src/modules/telemetry` | pass: 4 files, 41 tests (switch adoption: 4 tests)           |
| `npx prettier --check` on the touched files         | pass                                                         |
| `npm run lint`                                      | pass: 0 errors, 32 pre-existing warnings                     |
| `npm run build`                                     | pass                                                         |
| `npm run typecheck --workspace=@mandarin/backend`   | pass                                                         |
| `npm test` (changed scope)                          | pass                                                         |
| `npm run test:changed:backend`                      | pass                                                         |
| Route or event-type change (`npm run test:full`)    | not applicable: no route and no `ActivityEvent` member added |

## Status

- Landed: pure `computeSwitchAdoption` in `apps/backend/src/modules/telemetry/services/switchAdoption.ts`
  (completed = `confirmed_at` set, over distinct `transition_id`; empty input returns 0 with
  `insufficient: true`), plus its unit test.
- Fixture-only: no committed `PathTransitionEvent` writer exists (Epic 41 gap). Production rows come from
  `TelemetryReadRepository.listPathTransitions` and are empty until Epic 41 ships a writer. Recorded in the
  code comment of `switchAdoption.ts`.
- No event name is introduced; the metric reads the Prisma model only.
- Not done / limitations: live data waits on Epic 41's writer (open question).
