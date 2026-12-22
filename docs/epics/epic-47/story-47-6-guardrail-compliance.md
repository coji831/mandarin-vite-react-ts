---
purpose: "Story 47-6: speaking guardrail compliance — weekly minutes against the per-learner target and the two-consecutive-zero-output-week flag, read from Epic 37's events."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-6: Guardrail compliance

**Status:** completed

## Requirement

**As an** admin, **I want** weekly speaking minutes against each learner's target and a flag for two consecutive zero-output weeks, **so that** the guardrail's obedience is measured.

Target default is 120 minutes (2 h), derived from `weeklyStudyHours` (Prisma field on the learner profile). Events `speaking_session_logged` and `speaking_zero_output_flagged` are emitted by Epic 37.

### Acceptance criteria

- [x] Weekly minutes compared to the per-learner target (default 120).
- [x] Two consecutive zero-output weeks flagged (test on fixture events).

### Rules

- The zero-output emitter (cron or request path) is owned by Epic 37; this story reads fixtures.

## Verification

| Command                                             | Result                                                       |
| --------------------------------------------------- | ------------------------------------------------------------ |
| `npx vitest run apps/backend/src/modules/telemetry` | pass: 5 files, 57 tests (guardrail compliance: 16 tests)     |
| `npx prettier --check` on the touched files         | pass                                                         |
| `npm run format:check`                              | pass                                                         |
| `npm run lint`                                      | pass: 0 errors, 32 pre-existing warnings                     |
| `npm run lint:css --workspace=@mandarin/frontend`   | pass: 0 errors, 6 pre-existing warnings                      |
| `npm run build`                                     | pass (exit 0)                                                |
| `npm run typecheck --workspace=@mandarin/backend`   | pass                                                         |
| `npm test` (changed scope)                          | pass                                                         |
| Route or event-type change (`npm run test:full`)    | not applicable: no route and no `ActivityEvent` member added |

## Status

- Landed: pure functions in `apps/backend/src/modules/telemetry/services/guardrailCompliance.ts`:
  `resolveSpeakingTargetMinutes` (target from `weeklyStudyHours`; 120-minute floor by default, capped at
  1200), `computeWeeklySpeakingMinutes` (speaking minutes in the ISO week against the target), and
  `computeZeroOutputFlag` (run of zero-output completed weeks; flagged at two). Named constants for every
  number. Unit tests in `services/__tests__/guardrailCompliance.test.ts`, with pinned fixture timestamps.
- Only `speaking_session_logged` and `speaking_zero_output_flagged` are read; no event name is added.
  Empty input returns 0 with `insufficient: true`, never an error.
- No route (47-9). Not exported from the telemetry barrel, matching 47-4 and 47-5.
- Open question (Epic 37 owns the emitter): the zero-output flag is emitted from the request path
  (`SpeakingGuardrailService.getStatus`), not a cron. The module reads fixtures either way, so the answer
  affects only test timing.
- Not done / limitations:
  - The Epic 37 service also requires SRS or reading activity across the zero weeks before it flags a
    learner. This pure function has no activity input, so an away learner with past speaking history is
    flagged. Left for the activity-aware follow-up owned by 47-9 or the reports wiring.
  - Decided at close (2026-12-22): the target unit is hours. `weeklyStudyHours` on PhaseGate is Int, nullable,
    with values 7, 5, 3, 2 and no default; the floor is 120 minutes. Test "treats weeklyStudyHours as hours",
    commit `2fab7d16`. Epic 37 AC5 was not re-read in this close.
