# Story 55-2: HSK goal store (backend)

**Status:** planned

## Requirement

**As a** signed-in learner, **I want** my HSK goal (level 1 or 2) kept on the server, **so that** the HSK page shows the
same level on every device.

Guests never call this endpoint; their goal is device storage (S9).

### Acceptance criteria

- [ ] A new `HskGoal` model with `userId` unique and `level` of 1 or 2 exists in `apps/backend/prisma/schema.prisma`, with
      an additive migration (verify: `npm run db:local`, then the migration applies cleanly).
- [ ] `GET /v1/hsk/goal` returns the caller's goal, or `null` when none is set; `PUT /v1/hsk/goal` sets it; both require
      auth and reject a level other than 1 or 2 (verify: backend HTTP test).
- [ ] Both routes exist in `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` with the same verb and path.

### Rules

- Auth required on both routes; an unauthenticated call is refused, not answered with a default.
- `level` is `1 | 2` only; HSK 3 to 6 are not goals in this epic.

## Verification

| Command                                        | Result                                 |
| ---------------------------------------------- | -------------------------------------- |
| `npm run env:doctor`                           | <names the database the run reaches>   |
| `npm run test:integration` (in `apps/backend`) | <pass, or the key line of the failure> |
| `npm run check`                                | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
