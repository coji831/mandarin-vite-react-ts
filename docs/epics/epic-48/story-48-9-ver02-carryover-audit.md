---
purpose: "Story 48-9 - VER-02: carryover accuracy and lag-threshold audit over at least 16 simulated weeks, with the pivot telemetry results"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-9: VER-02 carryover audit

**Status:** planned

## Requirement

**As a** platform owner, **I want** the carryover maths and the pivot telemetry checked over a long simulated history, **so that** the launch gate VER-02 is evidence and not an assumption.

The carryover calculator is the pure function from epic 41 (story 41-2). The pivot telemetry is the 47 read path. Both run over seeded histories on the disposable `TEST_DATABASE_URL` (the Neon `test` branch).

### Acceptance criteria

- [ ] The audit runs over at least 16 simulated weeks of seeded history (AC6).
- [ ] The carryover accuracy and the lag-threshold results are recorded with their counts.
- [ ] The pivot telemetry results from the 47 read path are recorded.

### Rules

- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Verification

| Command                                                  | Result                  |
| -------------------------------------------------------- | ----------------------- |
| `npm run test:integration --workspace=@mandarin/backend` | planned (disposable DB) |

## Status

- Commits: none yet.
- Not done / limitations: planned. The simulation harness is not in the tree yet; it is built in this story.
