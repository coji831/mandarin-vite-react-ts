---
purpose: "Story 45-G4 - fitting batch run against a disposable database with at least 400 review_rating fixtures, producing a source='fitted' UserSrsParams row (gap 5, 45 AC5)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 45-G4: Fitting run

**Status:** planned

## Requirement

**As a** platform owner, **I want** the fitting batch run once on a database, **so that** 45 AC5 is proven by a `source = 'fitted'` row and not only by unit tests.

The batch is `npm run script:fit-srs-params --workspace=@mandarin/backend`, which runs `npx tsx scripts/dev/fit-srs-params.ts` (`apps/backend/package.json:44`). It selects users at the review floor (about 400 reviews) and calls `SrsFittingService.fitUserIfDue`. The `UserSrsParams` model has `source` (default `"default"`), `fittedAt` and `reviewCountAtFit`.

### Acceptance criteria

- [ ] At least 400 `review_rating` fixture events exist for one user on the disposable database.
- [ ] The batch runs with `NODE_ENV=production` and an explicit `DATABASE_URL`, per the 45 ops prerequisite.
- [ ] A `UserSrsParams` row with `source = 'fitted'` is observed afterward (45 AC5).
- [ ] 45 README named gap 5 and the AC5 box are updated with the run reference.

### Rules

- Scheduling the batch in production is owner operations and is outside this plan.
- The disposable database is never the shared dev database.

## Verification

| Command                                                                       | Result  |
| ----------------------------------------------------------------------------- | ------- |
| `npm run script:fit-srs-params --workspace=@mandarin/backend` (disposable DB) | planned |
| query for `UserSrsParams` with `source = 'fitted'` on the disposable DB       | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned. Needs the owner's disposable `DATABASE_URL`.
