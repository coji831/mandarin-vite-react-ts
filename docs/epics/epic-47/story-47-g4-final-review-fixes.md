---
purpose: "Story 47-G4 - final-review fixes: HIGH pg timestamp parsers in the verify query helper, MEDIUM integration helper header, LOW doc wording"
status: completed
last-verified: 2026-12-22
type: story
---

# Story 47-G4: Final-review fixes

**Status:** completed

## Requirement

**As a** platform owner, **I want** the final-review findings from the 47 close fixed, **so that** the verification helper shows correct dates and the docs state the real env contract.

### Acceptance criteria

- [x] HIGH: `apps/backend/scripts/verify/query.ts` parses OIDs 1114 (timestamp without time zone) and 1082 (date) as their text form through a `types.getTypeParser` override on the pg client. Test: `tests/integration/verify-query-read-only.test.ts`, the timezone cases (UTC, Asia/Tokyo, America/Los_Angeles). Behaviour change: timestamp and date values print as stored text, not as UTC ISO strings.
- [x] MEDIUM: the header of `apps/backend/tests/integration/helpers/db.ts` already names `TEST_DATABASE_URL` (fixed by the test-database commit `eedb64cf`). Verified by grep: no `.env.test` remains under `apps/backend`. No edit in this story.
- [x] LOW: the pivot adapter row in `docs/planning/epics-25-49.md` (rows 271-272) already names epic 47 and story 47-12. Verified by read; no edit in this story.
- [x] LOW: integration-run rows in `docs/epics/epic-47/README.md` (rows 184 and 201) and `verification-artifact-47-1.md` (row 188) name `TEST_DATABASE_URL`. Correction note 2026-12-22 is the target value.

### Rules

- Fixes are behaviour-preserving except the timestamp parser change, which is recorded as a behaviour change for review.

## Verification

| Command                                                                                                                         | Result                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `npx vitest run --config vitest.integration.config.ts tests/integration/verify-query-read-only.test.ts` (before the parser fix) | 3 of 6 FAIL (UTC, Asia/Tokyo, America/Los_Angeles timestamp and date cases shifted to ISO UTC) |
| `npx vitest run --config vitest.integration.config.ts tests/integration/verify-query-read-only.test.ts` (after the parser fix)  | 6 of 6 PASS                                                                                    |
| `npm run typecheck --workspace=@mandarin/backend`                                                                               | PASS (`tsc --noEmit`, no output)                                                               |
| `npm run lint --workspace=@mandarin/backend` (`eslint .`)                                                                       | PASS (no findings printed)                                                                     |
| `npm run test:full --workspace=@mandarin/backend`                                                                               | PASS: 324 files, 3323 tests                                                                    |

## Status

- Commits: the fix commit `fix(epic-47): parse pg timestamps in verify query, close review items` (shortened to fit the 72-character gate 21 limit).
- Landed: HIGH parser override in `scripts/verify/query.ts` with the timezone test. MEDIUM `db.ts` header was already correct (no edit). LOW planning row was already correct (no edit). LOW integration-run rows now name `TEST_DATABASE_URL`.
- Behaviour change (recorded for review): verify query prints timestamp and date values as the stored text, not UTC ISO strings.
- Not done / limitations: none in scope.
