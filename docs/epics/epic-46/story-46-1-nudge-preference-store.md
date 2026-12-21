---
purpose: "Story 46-1 — NudgePreference store, learner timezone and GET/PUT nudge-preference route (re-homed from Epic 44)"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-1: Nudge preference store, timezone and route

**Status:** planned

## Requirement

**As a** registered learner, **I want** my practice-nudge choice and timezone stored, **so that** the Epic 44 nudge can reach me only when I opted in and outside quiet hours.

Re-homed from Epic 44 (AC5 live) on 2026-12-22; the nudge rule and service do not change.

### Acceptance criteria

- [ ] Prisma model `NudgePreference` (`userId @id` FK User cascade, `optedIn Boolean @default(false)`, `timeZone String?`, `updatedAt`) with a migration. Verify: schema and migration test.
- [ ] Store-backed `NudgeOptInSource` and `LearnerTimeZoneSource` replace the fail-closed sources in `nudge-sources.ts`; a missing row means opted out. Verify: unit tests.
- [ ] `GET` and `PUT /v1/assistant/nudge-preference`, auth required, `{success, data}` envelope, `ROUTE_PATTERNS` entry, OpenAPI contract test. Verify: contract test.
- [ ] An invalid IANA zone returns 400. Verify: controller test.

### Rules

- Guest gets 401; no guest-keyed store (BM L1).
- No new event; no change to the rule or service.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
