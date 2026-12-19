---
purpose: "Story 37-1 — Seam contracts: shared constants, route patterns, Prisma models, migration"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 37-1: Seam contracts: shared constants, route patterns, Prisma models, migration

**Status:** planned

## Requirement

**As a** backend and frontend engineer, **I want** the shared constants, route keys and Prisma models to exist first, **so that** the module and the UI import one source.

Contract-first: no service logic lands here.

### Acceptance criteria

- [ ] `packages/shared-constants/src/speaking-guardrail.js` exports `SPEAKING_TARGET_FLOOR_MINUTES = 120`, `SPEAKING_TARGET_MAX_MINUTES = 1200`, the prompt length, topic prompts and tutor links, with `.d.ts`. _Verify: constants test._
- [ ] `ROUTE_PATTERNS` gains the status, log and target routes; `/v1/speaking/attempts` is unchanged. _Verify: route-patterns test._
- [ ] Prisma models `SpeakingLog` (`clientLogId` unique per user, `isoWeekKey` index), `SpeakingTarget` (`userId` unique), `SpeakingNudge` (`userId`, `kind`, `isoWeekKey` unique) with one additive migration. _Verify: `prisma validate` and migration review._

### Rules

- Additive migration only; follow `prisma-schema-changes`.
- Shared constants stay dependency-free.

## Verification

| Command                     | Result  |
| --------------------------- | ------- |
| `npm run typecheck`         | pending |
| shared-constants `npm test` | pending |

## Status

- Commits: 10
- Not done / limitations: none
