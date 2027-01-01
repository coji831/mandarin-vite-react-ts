# Story 55-2: HSK goal store (backend)

**Status:** completed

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

| Command                                        | Result                                                                                                                                                                                                                                                                     |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run env:doctor`                           | LOCAL `localhost:5434/app` (DATABASE_URL) and `localhost:5434/app_test` (TEST_DATABASE_URL), from `.env.db.local`; no shared Neon target                                                                                                                                   |
| `npm run test:integration` (in `apps/backend`) | 71 of 72 files pass (579 tests, 5 skipped), including `hsk-goal-repository` and `admin-study-write-refusal`. One file fails at load: `progress-summary.test.ts`, "Failed to seed the 102-character writing list for Progress, found 74". Not in this change; see Not done. |
| `npm run check`                                | Pass, 14 of 14 gates (after `generate:system-map`)                                                                                                                                                                                                                         |
| `npm run test:full`                            | 2 failures, neither in this change: `tone-gate-drills-seed` sha256 against `content/seed/manifest.json`, and `SubsetReachable` (frontend list vs seed set). Story 55-1 (`28ad8d6`) changed the seed and manifest without the frontend list.                                |
| `npm run build`, `format:check`, `lint`        | Pass (lint: 0 errors, pre-existing warnings)                                                                                                                                                                                                                               |
| backend unit and HTTP tests (`hsk-goal`)       | 17 pass (service unit, controller HTTP contract: guest 401, level 1/2 only, admin 403 on write)                                                                                                                                                                            |

## Status

- Commits: `HskGoal` model and additive migration `story_55_2_add_hsk_goal`; `GET` and `PUT /v1/hsk/goal` (RequireAuthGuard, PUT also DenyAdminStudyWriteGuard); `ROUTE_PATTERNS.hskGoal`; `HskGoalModule` registered in `AppModule`; the route classified as a study write in `admin-study-write-refusal`.
- Not done / limitations: (1) `progress-summary.test.ts` and the two `test:full` failures come from story 55-1 (`28ad8d6`); they go to 55-1's owner, not this story. (2) Guest goal stays in device storage (S9), no backend call.
