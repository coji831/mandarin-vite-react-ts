---
purpose: "Story 31-9 — post-gate router link edit (moved Epic 30 Story 30.7 link clause): GoalRouterWizard links to /learn/tone-gate when unpassed; link-only, no guard, no redirect loops"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 31-9: Post-Gate Router Link Edit (Moved 30.7 Link Clause)

**Status:** planned

## Requirement

**As a** learner, **I want** the goal router to link to the tone gate when my gate is unpassed, **so
that** I know where I am in the gate → router → loops order without the router being locked.

Moved from Epic 30 Story 30.7's link clauses (recorded 2026-12-15; owner-approved Q10 option C1 —
UX sequencing only).

### Acceptance criteria

- [ ] The shipped Epic 30 router surface (`/learn/goal-router`, `GoalRouterWizard` / commit area) links
      to `/learn/tone-gate` when the gate is unpassed, reading existing `GET /v1/tone-gate/status`; no
      new route.
- [ ] **Link-only edit:** the router is not guarded and does not redirect on `toneGatePassed`;
      `RequireToneGateGuard` stays on Epics 35/38 study queues only.
- [ ] No redirect loops and no automatic first-run redirect added to login/register.
- [ ] RTL navigation test: router → gate link when unpassed; passed state behaves per status; guest and
      registered covered; the M1 test assertion that the router renders no `/learn/tone-gate` link is
      updated with the link edit.

### Rules

- **Dependency:** blocked until 31-8 lands the `/learn/tone-gate` route and `paths.ts` constant; the
  gate pass CTA → `/learn/goal-router` when `track` is null lives in 31-8.
- **Epic 34 dependency:** none; **Q11 gate (31-1):** none for the link (status endpoint exists).
- Sequencing, not authorization — the router is never guarded.

## Verification

| Command                                                               | Result  |
| --------------------------------------------------------------------- | ------- |
| RTL navigation tests: router ↔ gate link; no guard; no redirect loops | not run |
| `npm run check:page-inventory`                                        | not run |
| `npm run typecheck; npm test --workspace=@mandarin/frontend`          | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: blocked on 31-8 route/constant
