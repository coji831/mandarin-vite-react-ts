---
purpose: "Story 46-1 — NudgePreference store, learner timezone and GET/PUT nudge-preference route (re-homed from Epic 44)"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-1: Nudge preference store, timezone and route

**Status:** completed

## Requirement

**As a** registered learner, **I want** my practice-nudge choice and timezone stored, **so that** the Epic 44 nudge can reach me only when I opted in and outside quiet hours.

Re-homed from Epic 44 (AC5 live) on 2026-12-22; the nudge rule and service do not change.

### Acceptance criteria

- [x] Prisma model `NudgePreference` (`userId @id` FK User cascade, `optedIn Boolean @default(false)`, `timeZone String?`, `updatedAt`) with a migration. Verify: schema and migration test.
- [x] Store-backed `NudgeOptInSource` and `LearnerTimeZoneSource` replace the fail-closed sources in `nudge-sources.ts`; a missing row means opted out. Verify: unit tests.
- [x] `GET` and `PUT /v1/assistant/nudge-preference`, auth required, `{success, data}` envelope, `ROUTE_PATTERNS` entry, OpenAPI contract test. Verify: contract test.
- [x] An invalid IANA zone returns 400. Verify: controller test.

### Rules

- Guest gets 401; no guest-keyed store (BM L1).
- No new event; no change to the rule or service.

## Verification

| Command                                                              | Result                                                                                                            |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/assistant src/nest` (apps/backend)       | 45 files, 533 tests passed                                                                                        |
| `npm run test:full`                                                  | backend 308 files / 3187 tests, frontend 281 files / 2189 tests, shared-utils 1 file / 16 tests: all passed       |
| `npm run typecheck` (apps/backend)                                   | clean                                                                                                             |
| `npm run format:check`, `lint`, `lint:css`, `build`, `test` (Tier 1) | format:check clean, lint 0 errors (32 pre-existing warnings), lint:css 0 errors, build clean, npm test all passed |
| `npm run check:commit-message` (gate 21)                             | passed (every checked commit message follows the template)                                                        |

## Status

- Landed: `NudgePreference` model and additive migration; store-backed opt-in and timezone sources wired into the daily plan; `GET` and `PUT /v1/assistant/nudge-preference` (`RequireAuthGuard`, `{success, data}`, server-side IANA check, 400 on invalid); `ROUTE_PATTERNS.assistantNudgePreference`; OpenAPI path and contract test.
- Not done / limitations: the settings switch that calls the route is Story 46-2.
