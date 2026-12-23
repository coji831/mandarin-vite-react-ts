---
purpose: "Story 45-G3 - srs-params-persistence and review-rating-rollback integration tests run against a disposable database, not skipped (gap 4, 45 AC3)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 45-G3: Database integration tests for SRS params and rollback

**Status:** planned

## Requirement

**As a** platform owner, **I want** the `UserSrsParams` persistence round trip and the `review_rating` rollback proven against a real database, **so that** 45 AC3 and the ADR-06 rollback clause are evidenced, not only mocked.

The two tests are `apps/backend/tests/integration/srs-params-persistence.test.ts` and `apps/backend/tests/integration/review-rating-rollback.test.ts`. Both read `DATABASE_URL` through `getDatabaseUrl()`, throw when it is unset, and skip when the database does not answer a probe. A skip is not a pass.

### Acceptance criteria

- [ ] Both tests run against a disposable database supplied through `DATABASE_URL`, and the run reports them as executed, not skipped.
- [ ] The `UserSrsParams` row-level round trip is recorded (45 AC3).
- [ ] The rollback test proves a failing `review_rating` write rolls the review back.
- [ ] 45 README named gap 4 and the AC3 box are updated with the run reference (the box is ticked only when the run proves it).

### Rules

- The disposable database is never the shared dev database.
- The `TEST_DATABASE_URL` wording in the 45 README is superseded by `DATABASE_URL` (corrected in the plan commit).

## Verification

| Command                                                                                                                | Result  |
| ---------------------------------------------------------------------------------------------------------------------- | ------- |
| `npx vitest run --config vitest.integration.config.ts tests/integration/srs-params-persistence.test.ts` (apps/backend) | planned |
| `npx vitest run --config vitest.integration.config.ts tests/integration/review-rating-rollback.test.ts` (apps/backend) | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned. Needs the owner's disposable `DATABASE_URL`.
