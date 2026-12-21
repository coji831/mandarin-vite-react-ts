---
purpose: "Story 45-03 — UserSrsParams repository with read-on-schedule and default fallback; a bad row falls back to defaults and logs"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 45-03: `UserSrsParams` repository and fallback

**Status:** planned

## Requirement

**As a** learner, **I want** my scheduling to use my own FSRS parameters when they exist, **so that** a fitted or retention-tuned schedule is applied, and a missing or broken row never blocks a review.

Context: depends on 45-01 (model) and feeds 45-04 (scheduler) and 45-05 (fitting writes).

### Acceptance criteria

- [ ] A repository reads `UserSrsParams` by user on every schedule call; the write path is used only by the fitting job and by a retention change. Verify: repository tests.
- [ ] No row means `DEFAULT_PARAMS` from `srs-core`; no per-user row is written at creation. Verify: test with no row asserts no insert.
- [ ] A row that fails validation (`requestRetention` outside 0.85–0.90, weight count not 21, non-finite weight) falls back to defaults and logs a warning. Verify: three bad-row tests; the log line is asserted.

### Rules

- `decision: recommendation taken, 2026-12-21` — a per-user row is written only after a fit or a retention change.
- The repository is the only Prisma caller for this model; no component or hook touches it.

## Verification

| Command | Result  |
| ------- | ------- |
| not run | planned |

## Status

- Commits: none yet.
- Not done / limitations: all of it; the story has not started.
