---
purpose: "Story 44-04 — Daily plan: request-time rule scheduler, per-user UTC-day cache, thin Guardian-checked LLM summary, IAIQuota budget"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 44-04: Daily plan

**Status:** planned

## Requirement

**As a** learner, **I want** a short daily plan with a one-line summary, **so that** I know what to practise today.

The plan is a rule scheduler evaluated at request time. No scheduler package exists and there is no background job. Caching uses `CacheService`.

### Acceptance criteria

- [ ] The plan is produced by rules at request time; verify with a test and no background job.
- [ ] The summary is cached per (user, UTC day); verify with a cache-hit test.
- [ ] Guests get the rule-only plan with no LLM call; verify with a test.
- [ ] A summary failure returns the tasks with `summaryText: null`; verify with a test.

### Rules

- No autonomous agent. The summary is Guardian-checked.
- The summary's AI feature is an open question: escalate a new `AIFeature` value to Epic 34's contract; do not charge it to `made_for_you`.

## Verification

| Command                                              | Result                                 |
| ---------------------------------------------------- | -------------------------------------- |
| `npm run test:full`                                  | planned; filled at build               |
| `npm run typecheck --workspace=@mandarin/backend`    | planned; filled at build               |

## Status

- Commits: none yet.
- Not done / limitations: all of it; planned.
