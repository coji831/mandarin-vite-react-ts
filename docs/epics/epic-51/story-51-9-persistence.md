---
purpose: "Story 51-9: resume, save-failure and expired states for the daily session"
status: active
last-verified: 2026-12-28
type: story
---

# Story 51-9: Persistence

**Status:** completed

## Requirement

**As a** learner, **I want** a run I left to resume, and a failed save not to lose my answers, **so that** I can finish later.

Depends on 51-2. Decided (question 1): yes, one session row per user, created here.

### Acceptance criteria

- [x] `today-resume`: "Your session is saved", the steps left, "Continue session" (primary), "Read something".
- [x] `session-savefail`: "That rating was not saved. It is kept here." with a primary "Try again"; the rating goes to
      `ratingOutbox`.
- [x] `session-expired` shows when the sign-in has ended (not when a run is old): "Sign in and continue" returns to the
      same step with the kept answers. Returns to `/session` through the login page's `location.state.from`; the step is
      restored from the saved position, which is the last one the server accepted (see Status).

### Screens

| Screen             | Frame                                                       | Controls (variant · text → target)                                                                                       | States                                                                              | Value sources                                                                                              |
| ------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `today-resume`     | title "Your session is saved"; steps left line              | `Button` `primary` "Continue session" → `session-front` (the step saved); `Button` `secondary` "Read something" → `read` | screen state: resume. Button set: default, hover, focus, pressed, disabled, loading | steps left: the saved session row (decided, question 1: one row per user); the step list (51-2) for counts |
| `session-savefail` | neutral alert "That rating was not saved. It is kept here." | `Button` `primary` "Try again" → `session-read`                                                                          | screen state: error (owner confirms). Button set as above                           | the rating held in `ratingOutbox` (`apps/frontend/src/features/review/services/ratingOutbox.ts`)           |
| `session-expired`  | neutral alert "Your sign-in ended. Your answers are kept."  | `Button` `primary` "Sign in and continue" → `login`                                                                      | screen state: expired. Button set as above                                          | kept answers: `ratingOutbox`; shown when the sign-in has ended, not when a run is old                      |

### Rules

- A new table or column is added to the Prisma schema with a migration in the same change.

## Verification

| Command                                                                                         | Result                                                                                                                                             |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx prisma validate` (apps/backend)                                                            | valid                                                                                                                                              |
| `npx prisma migrate diff --from-schema <HEAD schema> --to-schema prisma/schema.prisma --script` | `CREATE TABLE "SessionRun"`, unique index on `userId`, cascade foreign key to `User`; additive only (no `DROP`); the migration file is this output |
| `npm run typecheck --workspace=@mandarin/backend`                                               | pass                                                                                                                                               |
| `npm run format:check`                                                                          | pass                                                                                                                                               |
| `npm run lint`                                                                                  | 0 errors; 33 warnings, the same count as 51-1, none in the files this story adds                                                                   |
| `npm run lint:css --workspace=@mandarin/frontend`                                               | 0 errors; 6 warnings in `SandhiDrill.css`, not touched here                                                                                        |
| `npm run build`                                                                                 | pass                                                                                                                                               |
| `npm run test:full` (run with `NODE_OPTIONS=--no-experimental-webstorage`, see Status)          | pass: 371 + 333 + 1 test files; 3762 + 2674 + 16 tests                                                                                             |
| `npm run check:module-boundaries`                                                               | pass                                                                                                                                               |
| `npm run generate:system-map`, then `npm run check:system-map`                                  | pass (`docs/README.md` and `docs/coverage.md` regenerated for the new module)                                                                      |
| `npm run check`                                                                                 | 11 of 13 gates pass; `check:doc-links` fails on the spine canary, which was already red at HEAD (see Status); not in `known-failures.md`           |

## Status

- Commits: recorded by `npm run epic:close`.
- Landed: the `SessionRun` table (one row per user: `itemIndex`, `step`, `updatedAt`), migration `20261228120000_add_session_run`;
  the `session-run` backend module with `GET`, `PUT` and `DELETE /v1/session/run` (`RequireAuthGuard`, the writes also
  `DenyAdminStudyWriteGuard`, `{ success, data }` envelope, `VALIDATION_ERROR` for a bad body); the route constant
  `sessionRun`, the wire types, the OpenAPI path and the `Session` tag; the header counts. Re-measured 2026-12-28: the spec has 88 path keys (matches the header's "88 route paths"), but the header's "27 backend modules" does not match the 35 folders under `apps/backend/src/modules/`; the header text is pinned by tests and is not edited here.
  Frontend: the run saves its position on each change for a signed-in learner, restores it when `/session` loads, and clears
  the row at the summary; a restored item past the queue starts the run at the first item; Today shows `today-resume` when a
  row exists; a kept rating shows `session-savefail` on the post-rating steps, "Try again" resends the outbox and goes to read;
  a rating held for an expired sign-in shows `session-expired`. Guests read and save nothing on the server.
- Not done / limitations:
  - Owner decision (2026-12-28), recorded in the epic README: Close from the first step goes to Today in its everyday state,
    and a run that has not moved leaves no saved row, so Today shows no resume screen. The wireframe is to be updated.
  - Owner question 1 says the saved run also holds the unconfirmed ratings. The scope named the position and the time only,
    so unconfirmed ratings stay in the device outbox (`ratingOutbox`), not in the row.
  - "Steps left" on `today-resume` is an estimate: the row does not hold the queue length, so it counts the fixed batch of
    `RUN_ITEM_COUNT` (5) items and not the new word. Exact for a full batch. Replacing epic: none named; saving the queue
    length would need an owner decision.
  - A saved position the queue no longer reaches (an item that no longer exists) is not restored: the run starts at the first
    item. Pinned by `useSessionRun.test.tsx` ("starts the run at the first item when the saved item is past the queue").
  - `session-expired` is raised by the rating path only. A write-step self-grade held for a sign-in stays in the outbox
    without the expired screen (`recordRunWrite` returns a boolean).
  - "Sign in and continue" returns to `/session` through `location.state.from`; the step comes from the last saved position.
    A position change made while the sign-in had ended is not saved, so the return can be one step behind.
  - `npm run check` (`check:doc-links`) is red on the spine canary in `docs/guides/design/spine-usage.md`: it states 179 files
    import `@coji831/spine-react`, and the derived count was already 189 at HEAD (this story adds one more file). It is not in
    `docs/guides/testing/known-failures.md`; it is a design-doc count for the owner or the epic close to re-derive.
  - The gates ran on Node 26.15.1, which exposes a global `localStorage` that breaks jsdom tests; the run needs
    `NODE_OPTIONS=--no-experimental-webstorage` (see 51-1).
