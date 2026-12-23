---
purpose: "Story 45-05 — backend FSRS parameter fitting job via @open-spaced-repetition/binding, ~400-review floor, monthly or at review-count doubling, 21-finite-weight validation, persists UserSrsParams with source fitted"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 45-05: Fitting job

**Status:** completed (2026-12-22; AC5 moved out to ENH-45-LINUX by owner decision, see the epic 45 README Moved-out records)

## Requirement

**As a** learner with enough review history, **I want** my FSRS parameters fitted to my own reviews, **so that** my schedule reflects how I actually remember.

Context: fitting inputs are the `review_rating` events from epic 32 plus `UserSrsParams`. The binding text names `@open-spaced-repetition/binding` as the optimizer.

### Acceptance criteria

- [x] The job runs only for users with at least about 400 `review_rating` events; below that it does nothing. Verify: test under and over the floor. (Correction 2026-12-22: the code floor is `MIN_REVIEWS_FOR_FIT = 2000` in `apps/backend/src/modules/review/services/srs-fitting.ts:15`; the 400 wording is stale, and the run in story 45-G4 used 2400 events against the 2000 floor.)
- [x] It runs monthly or when the review count doubles since the last fit. Verify: scheduling test with fixture timestamps.
- [x] The fitted weights must be 21 finite numbers, or the previous params are kept. Verify: invalid-output tests.
- [x] A successful fit persists `UserSrsParams` with `source = 'fitted'`. Verify: a fixture run writes the row.
- Moved out to ENH-45-LINUX (owner decision, 2026-12-22; the `binding-linux` CI job was removed in `293f8689`). Not a 45 v1 criterion. Recorded here: the Windows `win32-x64` load is verified (Verification table); the CI `linux-x64-gnu` and musl load is not observed, and it is not claimed.

### Rules

- Check support first: the package at version 0.6.3 publishes prebuilt `win32-x64-msvc` and `linux-x64-gnu`/`musl` binaries, and declares `engines.node >=24`; the repo declares `>=24` too. The Windows load and the CI load are still to be run in this story.
- The job runs outside the request path; a schedule call never waits on it.
- The batch script must run with `NODE_ENV=production` and an explicit `DATABASE_URL`, because the shared config may otherwise load a dev `.env.local`.
- No from-scratch fitter.

## Verification

| Command                                                                                            | Result                                                                                                                                       |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check`                                                                             | exit 0                                                                                                                                       |
| `npm run lint`                                                                                     | exit 0 (0 errors; 32 warnings, all frontend)                                                                                                 |
| `npm run lint:css --workspace=@mandarin/frontend`                                                  | exit 0                                                                                                                                       |
| `npm run build`                                                                                    | exit 0                                                                                                                                       |
| `npm test`                                                                                         | exit 0 (changed scope: backend 285 files / 3005 tests; frontend 270 / 2114; shared-constants 10 / 100; shared-utils 3 / 82; srs-core 1 / 16) |
| `npm run typecheck --workspace=@mandarin/backend`                                                  | exit 0                                                                                                                                       |
| `npm run test:parity`                                                                              | exit 0 (backend 8 / 8; frontend 8 / 8)                                                                                                       |
| `npm run test:full --workspace=@mandarin/backend`                                                  | exit 0 (285 files / 3005 tests)                                                                                                              |
| `npx vitest run src/modules/review src/modules/activity src/nest/guards` (run from `apps/backend`) | 33 files / 364 tests, exit 0                                                                                                                 |
| Binding load, win32-x64 (scratch probe, FSRS-6)                                                    | loads; `computeParameters` returns 21 finite weights                                                                                         |
| `npm run check:commit-message`                                                                     | run after the commit (gate 21 reads git history)                                                                                             |

## Status

- Commits: `50ace8bb` (fitting job), `8f9de979` (batch driver), `dd54d7db` (`binding-linux` CI job, removed from CI in `293f8689`).
- Closed 2026-12-22: AC1 to AC4 ticked; AC5 moved out to ENH-45-LINUX. Fitting run on the Neon `test` branch (story 45-G4): fixture user `srs-fit-fixture-user`, 2400 `review_rating` events, `fitted 1, failed 0`, one `UserSrsParams` row with `source = 'fitted'`.
- Binding: `@open-spaced-repetition/binding` 0.6.3, exact pin in `apps/backend`. The package's `optionalDependencies` are listed for every platform, but npm skips the `win32-x64-msvc` one under the Node 20 engine mismatch, so it was installed explicitly in the probe. The native load on this Windows box and a real `computeParameters` call (FSRS-6, 21 finite weights) were verified. The default model is FSRS-7 (35 weights), so the job passes `modelVersion: "FSRS-6"`.
- Node caveat: this box runs Node v20.19.4; the repo engines say `>=24`. Engines field unchanged.
- ActivityEvent TTL: `ACTIVITY_EVENT_TTL_MONTHS`, default 24, clamped to 12-24 (`apps/backend/src/shared/config/index.ts`). The harvest reads only `createdAt >= now - TTL months`, so it never reads past the retention window. Retention is explicit-invocation only (no scheduled purge yet), so older rows may still exist; the harvest window bounds them regardless.
- Floor: 2000 `review_rating` events in the TTL window (`MIN_REVIEWS_FOR_FIT = 2000`, `srs-fitting.ts:15`; corrected 2026-12-22 from the stale 400). Cadence: no prior fit is due; otherwise a calendar month since `fittedAt`, or `reviewCount >= 2 * reviewCountAtFit`.
- Migration `20261221130000_add_user_srs_fit_state`: two nullable additive columns on `UserSrsParams` (`fittedAt`, `reviewCountAtFit`). Required by the cadence rule, since the last-fit state cannot be read otherwise. Generated offline with `prisma migrate diff --from-schema ... --to-schema ... --script`.
- Activity read: the review module reads ActivityEvent only through `ActivityService.countEventsSince` and `listEventsSince` (the activity module's repository is the only production Prisma touch for that table, asserted by `activity-event-writer.test.ts`).
- Not done / limitations (as recorded 2026-12-21; the scheduler and batch-driver items were closed 2026-12-22):
  - `prisma migrate dev` was not run: pointed at the configured Neon development database, it reported that migration `20261220130000_add_path_transition_bridge` was modified after it was applied and would reset the public schema. It was not confirmed. The migration is not applied to any database here.
  - CI binary load not run. The story's Windows check is done; the CI `linux-x64-gnu` load is still open.
  - No scheduler or batch driver: `SrsFittingService.fitUserIfDue(userId, now)` is the entry point. A cron or batch driver is not wired (scheduling is deferred, as with the ActivityEvent purge).
  - The fit is not on any request path and `ReviewService` scheduling is unchanged.
