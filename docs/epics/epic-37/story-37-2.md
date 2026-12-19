---
purpose: "Story 37-2 — Module: repository, service, endpoints, openapi"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 37-2: Module: repository, service, endpoints, openapi

**Status:** planned

## Requirement

**As a** learner, **I want** to log speaking minutes, read my weekly status and set my target, **so that** the guardrail reflects what I actually spoke.

Lives in `apps/backend/src/modules/speaking-guardrail/`.

### Acceptance criteria

- [ ] The weekly sum groups by UTC ISO week from `completedAt`, correct across a week boundary. _Verify: unit test with a pinned clock._
- [ ] `POST /v1/speaking/log` is idempotent on `clientLogId` per user. _Verify: replay test._
- [ ] `PUT /v1/speaking/target` rejects below 120 and above 1200. _Verify: validation test._
- [ ] `GET /v1/speaking/status` returns minutes, target, zero weeks, flags and tutor links. _Verify: controller test._
- [ ] All three routes use `JwtAuthGuard` and appear in openapi; `/v1/speaking/attempts` is untouched. _Verify: guard test, diff check._

### Rules

- Repository owns Prisma; the service never touches it directly.
- User-facing errors follow `backend-error-messages`.

## Verification

| Command                                           | Result  |
| ------------------------------------------------- | ------- |
| `npm test --workspace=@mandarin/backend`          | pending |
| `npm run typecheck --workspace=@mandarin/backend` | pending |

## Status

- Commits: 20
- Not done / limitations: none
