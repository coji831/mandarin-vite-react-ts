---
purpose: "Story 48-8 - gated rollout (10%, 50%, 100%) and the rollback rehearsal against the deployment runbook, with the 47 stop signal"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-8: Rollout and rollback rehearsal

**Status:** planned

## Requirement

**As a** platform owner, **I want** the rollout and the rollback rehearsed before launch, **so that** a bad cohort can be reverted by a flag without data loss.

The runbook is `docs/guides/operations/deployment.md`, section `## Rollback` (line 482), with frontend rollback (line 484), backend rollback (line 501) and database migration rollback (line 526). The retirement note for the two-layer model is at line 503. Staging is owner-run; this story does not provision it.

### Step 0: launch precondition (before any rollout step)

Recorded 2026-12-23 (architect decision, owner final). Not a rollout step; the rollout cannot start until it is done.

- Production `FeatureFlag` rows `writing_surface_enabled`, `guardrail_nudges_enabled`, `bridge_enabled` and `month4_pivot_enabled` are ON with an empty cohort (an empty cohort means every signed-in learner). A missing row evaluates OFF.
- Set each row through `PUT /v1/admin/flags/:flagKey` (each write appends one `AuditLog` row), or through a reviewed one-off script. The seed is not the production path.
- Verify each row with a read before the deploy that carries 48-4. Record the four keys, the state read and the date in the Status below.
- Epic 48 README, section "Launch preconditions", holds the same requirement.

### Acceptance criteria

- [ ] The rollout runs 10%, then 50%, then 100%, each step gated by the 48-6 runner.
- [ ] The rollback drill reverts a flag and confirms the product returns to the prior state without data loss (AC2 and VER-04).
- [ ] The rehearsal is recorded: the flag, the step, the before and after state, and the date.

### Rules

- The stop signal is read from the 47 metrics (AC4), never from a manual call.
- The deployment runbook is changed only where the rehearsal proves a line wrong.

## Verification

| Command                                           | Result  |
| ------------------------------------------------- | ------- |
| `npm run check:doc-links`                         | planned |
| staging rehearsal (owner-run, record in this doc) | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned. Staging and the production rollout are owner actions.
