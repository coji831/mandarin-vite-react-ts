---
purpose: "Story 37-2 — Module: repository, service, endpoints, openapi"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 37-2: Module: repository, service, endpoints, openapi

**Status:** completed

## Requirement

**As a** learner, **I want** to log speaking minutes, read my weekly status and set my target, **so that** the guardrail reflects what I actually spoke.

Lives in `apps/backend/src/modules/speaking-guardrail/`.

### Acceptance criteria

- [x] The weekly sum groups by UTC ISO week from `completedAt`, correct across a week boundary. _Verify: unit test with a pinned clock._
- [x] `POST /v1/speaking/log` is idempotent on `clientLogId` per user. _Verify: replay test._
- [x] `PUT /v1/speaking/target` rejects below 120 and above 1200. _Verify: validation test._
- [x] `GET /v1/speaking/status` returns minutes, target, zero weeks, flags and tutor links. _Verify: controller test._
- [x] All three routes use `JwtAuthGuard` and appear in openapi; `/v1/speaking/attempts` is untouched. _Verify: guard test, diff check._

### Rules

- Repository owns Prisma; the service never touches it directly.
- User-facing errors follow `backend-error-messages`.

## Verification

| Command                                           | Result                                                        |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `npm test --workspace=@mandarin/backend`          | pass: 40 files, 563 tests (4 new files, 48 tests)             |
| `npm run typecheck --workspace=@mandarin/backend` | pass                                                          |
| `npm run format:check`                            | pass                                                          |
| `npm run lint`                                    | pass: 0 errors (30 pre-existing warnings, none in the module) |
| `npm run build`                                   | pass                                                          |
| `npm run check:module-boundaries`                 | pass                                                          |

## Status

- Commits: e5d59f7e
- Landed: `speaking-guardrail` module (repository, service, controller, module, validation), registered in `app.module.ts`, three openapi paths. Guard is `RequireAuthGuard` (the repo has no `JwtAuthGuard`). Status fields follow the 37-1 shared type (`isoWeekKey`, `weekMinutes`) plus a new `paceMinutes`.
- Not done / limitations: zero-week, guardrail and below-pace evaluation are stubs (0/false) until 37-3; no activity events here.
