---
purpose: "Story 44-06 — C17 LLM-as-judge spot-check on a 10 percent sample of E.4 generations, charged to the system spend cap, with a structured log"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 44-06: C17 judge sample

**Status:** planned

## Requirement

**As a** product owner, **I want** a sampled quality check on generated questions, **so that** I can see whether generated content is good without judging every item.

C17 is homed at this epic in the feature inventory (`docs/business/research/feature-inventory.md:105`). The judge runs on a 10 % sample and is charged to the system spend cap, not the learner quota.

### Acceptance criteria

- [ ] The sample rate is 10 % of E.4 generations; verify with an integration test over a fixed set of contentIds.
- [ ] The judge is charged to the system spend cap (`AICostService`), not `IAIQuota`; verify with a test.
- [ ] Each judged item writes one structured log record; verify with a test on the record shape.

### Rules

- The judge output is never shown to a learner.
- The sampling rule (stable hash of contentId) is chosen at build and recorded in this story's Status.

## Verification

| Command                                              | Result                                 |
| ---------------------------------------------------- | -------------------------------------- |
| `npm run test:full`                                  | planned; filled at build               |

## Status

- Commits: none yet.
- Not done / limitations: all of it; planned.
