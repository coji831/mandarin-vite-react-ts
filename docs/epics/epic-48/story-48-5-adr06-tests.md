---
purpose: "Story 48-5 - ADR-06 tests: flags evaluated at the API/router; telemetry non-blocking except review_rating, which rolls the review back on failure"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-5: ADR-06 tests

**Status:** planned

## Requirement

**As a** platform owner, **I want** tests that prove the ADR-06 clauses, **so that** the flag and telemetry rules are enforced by code and not only by the binding text.

The ADR-06 clause is recorded in the epic 48 binding Decisions: `review_rating` is written inside the SRS write transaction through `ActivityService.recordWithin(tx)`, and a failing write rolls the review back. All other telemetry is non-blocking. Flags are evaluated at the API or router. The existing failing-write test is `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts:615`.

### Acceptance criteria

- [ ] A test shows a client-side flag change does not unlock a flagged surface.
- [ ] A test shows a failing `review_rating` write rolls the review back (the existing test at line 615 is cited and extended if needed).
- [ ] A test shows a slow or failing telemetry sink does not fail or slow a non-`review_rating` request.

### Rules

- Do not change the same-transaction `review_rating` write path. It is the decision recorded in epic 32.

## Verification

| Command                                           | Result  |
| ------------------------------------------------- | ------- |
| `npm run test:full --workspace=@mandarin/backend` | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned. Needs 48-4 for the flag evaluation under test.
