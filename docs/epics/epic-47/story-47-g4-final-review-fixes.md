---
purpose: "Story 47-G4 - final-review fixes: HIGH pg timestamp parsers in the verify query helper, MEDIUM integration helper header, LOW doc wording"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 47-G4: Final-review fixes

**Status:** planned

## Requirement

**As a** platform owner, **I want** the final-review findings from the 47 close fixed, **so that** the verification helper shows correct dates and the docs state the real env contract.

### Acceptance criteria

- [ ] HIGH: `apps/backend/scripts/verify/query.ts` has no `pg` type parser (no `setTypeParser` match, checked 2026-12-22). Add parsers for OIDs 1114 (timestamp without time zone) and 1082 (date) so values are not shifted by the machine timezone, with a test.
- [ ] MEDIUM: the header of `apps/backend/tests/integration/helpers/db.ts` (lines 11-12) says tests use a `.env.test` database. Correct it to the current contract: `DATABASE_URL`, read by `getDatabaseUrl()`, shared with dev until separation.
- [ ] LOW: the pivot adapter row in `docs/planning/epics-25-49.md` owner text. Corrected in the plan commit (now epic 47, story 47-12).
- [ ] LOW: `TEST_DATABASE_URL` wording in `docs/epics/epic-47/README.md` and `verification-artifact-47-1.md`. Corrected in the plan commit to `DATABASE_URL`.

### Rules

- Fixes are behaviour-preserving except the timestamp parser change, which is recorded as a behaviour change for review.

## Verification

| Command                                           | Result  |
| ------------------------------------------------- | ------- |
| `npm run test:full --workspace=@mandarin/backend` | planned |
| `npm run typecheck --workspace=@mandarin/backend` | planned |

## Status

- Commits: none yet.
- Not done / limitations: the LOW items are recorded as done in the plan commit; the HIGH and MEDIUM items are open.
