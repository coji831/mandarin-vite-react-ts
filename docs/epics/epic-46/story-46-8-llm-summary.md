---
purpose: "Story 46-8 - thin LLM exam summary for registered users, deterministic for guests (epic 46 AC4)"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-8: LLM summary under IAIQuota, Guardian-validated (BE)

**Status:** planned

## Requirement

**As a** registered learner, **I want** a short written summary of my mock result, **so that** I know what to revise next.

Runs under Epic 34's `IAIQuota` per-user daily budget with no local cap, and is validated by the Epic 44 Guardian. Needs 46-9 and 46-10 landed first.

### Acceptance criteria

- [ ] Summary is generated only for authenticated users, through the AI gateway under `IAIQuota`; guests get a deterministic template summary and no model call. Verify: integration test for both.
- [ ] Output is Guardian-validated before return; a rejected summary falls back to the deterministic one. Verify: unit test.
- [ ] Quota exhausted returns the deterministic summary plus the reset time, not an error. Verify: unit test.
- [ ] Quota bucket is the existing AI-generation bucket (owner default); the row is added to 34's table doc. Verify: doc truth-check.

### Rules

- LOW carried from Epic 44 gate 12: quota check (`state`) and charge (`consume`) are separate around the model call (`GenerateContentService.ts:114-126`), so concurrent calls can overshoot. This story reserves or charges before the call, or records the accepted overshoot with a test.
- Edge: model error charges nothing; offline is a client concern.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
