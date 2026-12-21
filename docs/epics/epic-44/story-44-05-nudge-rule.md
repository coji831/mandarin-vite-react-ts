---
purpose: "Story 44-05 — One in-app nudge rule: opt-in default off, quiet hours 21:00–08:00 learner-local, A/B through the Epic 32/34 payload, fails closed without a timezone"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 44-05: Nudge rule

**Status:** planned

## Requirement

**As a** learner who opted in, **I want** one in-app practice nudge at a sensible time, **so that** I am reminded without being interrupted.

One rule, `nudge.review_due.v1`, evaluated at request time. Nothing is pushed and no background job runs. The rule lives in `apps/backend/src/modules/assistant/types/nudge.ts`.

### Acceptance criteria

- [ ] A new learner gets no nudge (`optInDefault: false`); verify with a unit test.
- [ ] Nothing is returned 21:00–08:00 learner-local; verify with a unit test on a fixed clock.
- [ ] A missing timezone or quiet-hours value returns `null` (fails closed); verify with a test.
- [ ] `experimentId` and `variant` come from the Epic 32 payload and the Epic 34 flag store; verify with a test.

### Rules

- In-app only; no push; no background job.
- Timezone storage is not in the tree (plan Risks). Do not add a schema change without returning to the owner.

## Verification

| Command                                              | Result                                 |
| ---------------------------------------------------- | -------------------------------------- |
| `npm run test:full`                                  | planned; filled at build               |

## Status

- Commits: none yet.
- Not done / limitations: all of it; planned.
