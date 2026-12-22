---
purpose: "Story 47-6: speaking guardrail compliance — weekly minutes against the per-learner target and the two-consecutive-zero-output-week flag, read from Epic 37's events."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-6: Guardrail compliance

**Status:** planned

## Requirement

**As an** admin, **I want** weekly speaking minutes against each learner's target and a flag for two consecutive zero-output weeks, **so that** the guardrail's obedience is measured.

Target default is 120 minutes (2 h), derived from `weeklyStudyHours` (Prisma field on the learner profile). Events `speaking_session_logged` and `speaking_zero_output_flagged` are emitted by Epic 37.

### Acceptance criteria

- [ ] Weekly minutes compared to the per-learner target (default 120).
- [ ] Two consecutive zero-output weeks flagged (test on fixture events).

### Rules

- The zero-output emitter (cron or request path) is owned by Epic 37; this story reads fixtures.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
