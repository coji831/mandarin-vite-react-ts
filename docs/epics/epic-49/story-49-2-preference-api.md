---
purpose: "Story 49-2 - stored script preference column and the preferences API"
status: planned
last-verified: 2026-12-23
type: story
---

# Story 49-2: Preference column and API

**Status:** planned

## Requirement

**As a** registered learner, **I want** my script choice saved to my account, **so that** it applies the next time I sign in.

Owner of the work: backend-engineer. Independent of 49-1. Decisions D9 and D10 in the [epic README](README.md#decisions) apply.

### Acceptance criteria

- [ ] A nullable `User.scriptPreference` column exists (migration `add_user_script_preference`, sorting after `20261223160000_add_carryover_weight`); a null value reads as `simplified`.
- [ ] `GET` and `PUT /v1/preferences/script` return `{success: true, data: {script}}`.
- [ ] A guest gets 401 `AUTH_REQUIRED`; an admin gets 403 on `PUT`; an invalid `script` gets 400 `VALIDATION_ERROR` "Failed to save script preference: ...".
- [ ] Schema, repository, service and controller tests pass.
- [ ] `apps/backend/src/shared/docs/openapi.yaml` describes both routes and `STUDY_WRITE_INVENTORY` in `apps/backend/tests/integration/admin-study-write-refusal.test.ts` lists the `PUT`.

### Rules

- New module `apps/backend/src/modules/preferences`; route constant `preferencesScript` in `packages/shared-constants/src/index.js` and `index.d.ts`; types in `packages/shared-types`.
- Additive column, no backfill; the migration follows the Prisma protocol.
- Run `npm run test:integration` in `apps/backend` and report any error verbatim.

## Verification

| Command                                   | Result  |
| ----------------------------------------- | ------- |
| `npm run test:full`                       | not run |
| `npm run test:integration` (apps/backend) | not run |

## Status

- Commits: none yet
- Not done / limitations: none recorded
