---
purpose: "Story 49-2 - stored script preference column and the preferences API"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 49-2: Preference column and API

**Status:** completed

## Requirement

**As a** registered learner, **I want** my script choice saved to my account, **so that** it applies the next time I sign in.

Owner of the work: backend-engineer. Independent of 49-1. Decisions D9 and D10 in the [epic README](README.md#decisions) apply.

### Acceptance criteria

- [x] A nullable `User.scriptPreference` column exists (migration `add_user_script_preference`, sorting after `20261223160000_add_carryover_weight`); a null value reads as `simplified`.
- [x] `GET` and `PUT /v1/preferences/script` return `{success: true, data: {script}}`.
- [x] A guest gets 401 `AUTH_REQUIRED`; an admin gets 403 on `PUT`; an invalid `script` gets 400 `VALIDATION_ERROR` "Failed to save script preference: ...".
- [x] Schema, repository, service and controller tests pass.
- [x] `apps/backend/src/shared/docs/openapi.yaml` describes both routes and `STUDY_WRITE_INVENTORY` in `apps/backend/tests/integration/admin-study-write-refusal.test.ts` lists the `PUT`.

### Rules

- New module `apps/backend/src/modules/preferences`; route constant `preferencesScript` in `packages/shared-constants/src/index.js` and `index.d.ts`; types in `packages/shared-types`.
- Additive column, no backfill; the migration follows the Prisma protocol.
- Run `npm run test:integration` in `apps/backend` and report any error verbatim.

## Verification

| Command                                                   | Result                                                                     |
| --------------------------------------------------------- | -------------------------------------------------------------------------- |
| `npm run format:check`                                    | pass                                                                       |
| `npm run lint`                                            | 0 errors, 32 warnings                                                      |
| `npm run lint:css --workspace=@mandarin/frontend`         | 0 errors, 6 warnings                                                       |
| `npm run build`                                           | pass                                                                       |
| `npm run typecheck --workspace=@mandarin/backend`         | pass                                                                       |
| `npm test`                                                | pass                                                                       |
| `npm run test:full`                                       | pass (backend 3639, frontend 2285, shared 16)                              |
| `npm run test:integration` (apps/backend)                 | 54 files passed, 9 skipped; 518 tests passed, 24 skipped                   |
| `npm run check:system-map` and `npm run check:doc-links`  | pass                                                                       |
| `npm run db:migrate:deploy` and `npm run db:test:migrate` | `add_user_script_preference` applied to the development and test databases |

## Status

- Commits: one story commit
- Landed: `User.scriptPreference` (migration `20261223170000_add_user_script_preference`), the `preferences` module, `preferencesScript`, the shared types, the OpenAPI entries and the study-write inventory row.
- A failed `GET` returns 500 `LOAD_ERROR`; a failed `PUT` returns 500 `INTERNAL_ERROR` "Failed to save script preference", as in the nudge preference.
- `prisma migrate dev` asked for a reset of the development database (`add_path_transition_bridge` and `add_exam_attempt` were modified after they were applied), so it was not used. The SQL was generated with `prisma migrate diff` and applied with `migrate deploy`. That run also applied the five pending Epic 48 migrations to the development database.
- Not done / limitations: the checksum mismatch on those two older migrations is left as it is.
