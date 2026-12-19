---
purpose: "Story 37-1 — Seam contracts: shared constants, route patterns, Prisma models, migration"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 37-1: Seam contracts: shared constants, route patterns, Prisma models, migration

**Status:** completed

## Requirement

**As a** backend and frontend engineer, **I want** the shared constants, route keys and Prisma models to exist first, **so that** the module and the UI import one source.

Contract-first: no service logic lands here.

### Acceptance criteria

- [x] `packages/shared-constants/src/speaking-guardrail.js` exports `SPEAKING_TARGET_FLOOR_MINUTES = 120`, `SPEAKING_TARGET_MAX_MINUTES = 1200`, the prompt length, topic prompts and tutor links, with `.d.ts`. _Verify: constants test._
- [x] `ROUTE_PATTERNS` gains the status, log and target routes; `/v1/speaking/attempts` is unchanged. _Verify: route-patterns test._
- [x] Prisma models `SpeakingLog` (`clientLogId` unique per user, `isoWeekKey` index), `SpeakingTarget` (`userId` unique), `SpeakingNudge` (`userId`, `kind`, `isoWeekKey` unique) with one additive migration. _Verify: `prisma validate` and migration review._

### Rules

- Additive migration only; follow `prisma-schema-changes`.
- Shared constants stay dependency-free.

## Verification

| Command                                                                          | Result                              |
| -------------------------------------------------------------------------------- | ----------------------------------- |
| `npm run format:check`                                                           | pass                                |
| `npm run lint`                                                                   | 0 errors (30 pre-existing warnings) |
| `npm run build`                                                                  | pass                                |
| `npm run typecheck --workspace=@mandarin/backend`                                | pass                                |
| shared-constants `npm test`                                                      | 10 files, 85 tests pass             |
| `npx vitest run prisma/__tests__/speaking-guardrail-migration.test.ts` (backend) | 8 tests pass                        |
| `npx prisma validate` (backend)                                                  | schema valid                        |
| `npm test` (changed scope)                                                       | pass                                |
| `npm run check:commit-message`                                                   | see Status                          |

## Status

- Commits: filled by `npm run epic:close`
- Not done / limitations: the iTalki and Preply URLs
  (`https://www.italki.com/en/teachers/chinese`, `https://preply.com/en/online/chinese-tutors`) are plain
  links not fetched or confirmed live in this story (TODO for the owner to confirm before 37-6 ships).
  The migration is hand-written like its siblings (`prisma migrate dev` is unusable here); it was not
  applied to a database or diffed against a shadow DB.
