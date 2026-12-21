---
purpose: "Story 46-6 - score prediction from the latest completed mock (epic 46 AC2)"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-6: Score prediction per part (BE)

**Status:** planned

## Requirement

**As a** learner, **I want** a predicted score for each exam part, **so that** I know whether I am ready.

Owner default: predicted scaled score equals accuracy percent on the latest completed mock of that part, with a pass or not-yet band; no model in v1.

### Acceptance criteria

- [ ] Prediction is a pure function of the latest completed attempt per part; no attempt returns an explicit `none` (empty state). Verify: unit test.
- [ ] Band thresholds are constants with one locked fixture each. Verify: unit test.
- [ ] Guest prediction is computed from the session-local attempt passed in the request; users from the stored attempt. Verify: integration test.

### Rules

- No LLM and no model; deterministic.
- Edge cases: no attempts, one attempt, incomplete attempt ignored.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
