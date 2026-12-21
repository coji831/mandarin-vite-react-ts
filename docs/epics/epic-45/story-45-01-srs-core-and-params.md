---
purpose: "Story 45-01 — srs-core package (pinned ts-fsrs 5.4.1, repeat/next/get_retrievability/rollback, explicit now, requestRetention validation) plus the UserSrsParams model and an additive migration"
status: in-progress
last-verified: 2026-12-21
type: planning
---

# Story 45-01: `srs-core` package and `UserSrsParams`

**Status:** in-progress

## Requirement

**As a** learner's review engine, **I want** one pure-TypeScript FSRS package pinned to ts-fsrs 5.4.1 and a per-user parameter row, **so that** frontend and backend schedule with the same engine and the parameters can be stored.

Context: `packages/srs-core` and `UserSrsParams` do not exist in the tree (checked 2026-12-21). `SrsCardState` already has `stabilityDays`, `state` and `lapses`; it lacks `difficulty`, `elapsedDays` and `scheduledDays`.

### Acceptance criteria

- [x] `packages/srs-core` is `@mandarin/srs-core`, pure TypeScript, depends on `ts-fsrs` at exactly `5.4.1` (no caret or tilde). Verify: `package.json` check in the story's test.
- [x] Exposes `repeat`, `next`, `get_retrievability`, `rollback`; each takes an explicit `now` and never reads the wall clock. Verify: unit tests with a fixed `now`.
- [x] `requestRetention` is validated to 0.85–0.90; outside it, a typed `InvalidRetentionError` is thrown. Verify: unit tests at 0.84, 0.85, 0.90, 0.91.
- [ ] Prisma: `UserSrsParams` model plus an additive migration. `SrsCardState` gains `difficulty`, `elapsedDays`, `scheduledDays` with defaults; existing rows stay valid. `stabilityDays` is reused, not re-added. Verify: `prisma migrate` applies on a clean database and on the existing one.

### Rules

- Pure TypeScript; no Nest, Prisma or DOM imports inside `packages/srs-core`.
- Exact pin. A ts-fsrs bump is a parity event (story 45-02).
- Default weights are one shared set in `srs-core` (`DEFAULT_PARAMS`).
- `decision: recommendation taken, 2026-12-21` — pure-TypeScript `srs-core` over pinned ts-fsrs 5.4.1 (option A); default `requestRetention` 0.90; shared default weights, per-user row only after a fit or retention change.

## Verification

| Command                                                                                                                                                                                                 | Result                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `npx tsc --noEmit` in `packages/srs-core`                                                                                                                                                               | pass                                                                                                                       |
| `npm test` in `packages/srs-core` (vitest, 16 tests: 21 default weights, exact ts-fsrs pin, retention 0.84/0.85/0.90/0.91 band, deterministic `repeat`/`next` at fixed `now`, retrievability, rollback) | pass, 16/16                                                                                                                |
| `npx prisma validate` and `npx prisma generate` in `apps/backend`                                                                                                                                       | pass                                                                                                                       |
| `npx prisma migrate diff --from-schema <HEAD schema> --to-schema prisma/schema.prisma --script`                                                                                                         | additive only; matches `20261221120000_add_user_srs_params/migration.sql`                                                  |
| `npm run format:check`                                                                                                                                                                                  | pass                                                                                                                       |
| `npm run lint`                                                                                                                                                                                          | 0 errors (32 pre-existing warnings)                                                                                        |
| `npm run lint:css --workspace=@mandarin/frontend`                                                                                                                                                       | 0 errors (6 pre-existing warnings)                                                                                         |
| `npm run build`                                                                                                                                                                                         | pass                                                                                                                       |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                                                                       | pass                                                                                                                       |
| `npm test` (changed scope)                                                                                                                                                                              | pass                                                                                                                       |
| Migration applied on a clean database and on the existing one                                                                                                                                           | not run: no database access from this session; owner to verify with `npm run db:migrate:deploy` against a scratch database |

## Status

- Landed: `packages/srs-core` (`@mandarin/srs-core`, ts-fsrs pinned to exactly 5.4.1) exporting `repeat`, `next`, `getRetrievability` (camelCase, see below), `rollback`, `createCard`, `DEFAULT_PARAMS` (21 FSRS-6 weights, requestRetention 0.90), and typed `InvalidRetentionError` (band 0.85-0.90, no clamping). Fuzz is disabled so output is deterministic. `UserSrsParams` model, `SrsCardState.difficulty`/`elapsedDays`/`scheduledDays` columns, and the additive migration `20261221120000_add_user_srs_params`. The stale epic-34 comment in `schema.prisma` now says epic 45.
- Deviations: `get_retrievability` is exported as `getRetrievability` to follow the repo's camelCase TypeScript convention. `UserSrsParams` carries the story's field list only; `fittedAt` and `reviewCountAtFit` are deferred to story 45-05. The migration is hand-written from `prisma migrate diff` output, matching the repo's convention for this schema (`migrate dev` is unusable here).
- Commit: `e6e09007`.
- Not done / limitations: AC4 is open. The migrations `20261221120000_add_user_srs_params` (45-01) and `20261221130000_add_user_srs_fit_state` (45-05) are not applied to any database; `migrate dev` is blocked by unresolved drift on the Neon development database (`20261220130000_add_path_transition_bridge`). Owner-gated ops item; the story stays `in-progress` until the apply is verified. No FE or BE import of `@mandarin/srs-core` yet; that is story 45-04 and 45-06.
