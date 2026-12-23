---
purpose: "Story 48-4 - FeatureFlag model and API/router evaluation for the pivot, bridge, writing surface and guardrail nudges"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-4: Feature flags

**Status:** planned

## Requirement

**As a** platform owner, **I want** release flags evaluated on the server, **so that** turning a flag off returns the prior behaviour without a deploy and a client cannot unlock a surface.

No `FeatureFlag` model exists in `apps/backend/prisma/schema.prisma` today. Keys named in the binding pre-answers: `month4_pivot_enabled` and `path_switcher_enabled`. Keys for the bridge, the writing surface and the guardrail nudges are named in this story.

Store decision (recorded in the epic README): the recommended default is that 48 builds `FeatureFlag` as the release store. The binding text says the store is epic 34's, and that line is not edited until the owner acknowledges the reversal.

### Acceptance criteria

- [ ] `FeatureFlag` (`flag_key`, `is_enabled`, `rollout_cohort`, `updated_by_admin_id`) exists; every toggle writes an `AuditLog` row (48-2).
- [ ] Evaluation happens in the API or router. A client-side flag change does not unlock a surface (tested in 48-5).
- [ ] Turning a flag off returns the prior behaviour with no orphaned rows (AC2; proven in 48-7).
- [ ] A flag with no row evaluates to off (recommended default).

### Rules

- A flag that cannot be evaluated falls back to the prior behaviour.
- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Verification

| Command                                                  | Result                  |
| -------------------------------------------------------- | ----------------------- |
| `npm run test:full --workspace=@mandarin/backend`        | planned                 |
| `npm run test:integration --workspace=@mandarin/backend` | planned (disposable DB) |

## Status

- Commits: none yet.
- Not done / limitations: planned. The store question is open for the owner (see the epic README Decisions).
