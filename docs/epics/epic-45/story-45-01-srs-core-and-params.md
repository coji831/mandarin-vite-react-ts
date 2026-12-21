---
purpose: "Story 45-01 — srs-core package (pinned ts-fsrs 5.4.1, repeat/next/get_retrievability/rollback, explicit now, requestRetention validation) plus the UserSrsParams model and an additive migration"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 45-01: `srs-core` package and `UserSrsParams`

**Status:** planned

## Requirement

**As a** learner's review engine, **I want** one pure-TypeScript FSRS package pinned to ts-fsrs 5.4.1 and a per-user parameter row, **so that** frontend and backend schedule with the same engine and the parameters can be stored.

Context: `packages/srs-core` and `UserSrsParams` do not exist in the tree (checked 2026-12-21). `SrsCardState` already has `stabilityDays`, `state` and `lapses`; it lacks `difficulty`, `elapsedDays` and `scheduledDays`.

### Acceptance criteria

- [ ] `packages/srs-core` is `@mandarin/srs-core`, pure TypeScript, depends on `ts-fsrs` at exactly `5.4.1` (no caret or tilde). Verify: `package.json` check in the story's test.
- [ ] Exposes `repeat`, `next`, `get_retrievability`, `rollback`; each takes an explicit `now` and never reads the wall clock. Verify: unit tests with a fixed `now`.
- [ ] `requestRetention` is validated to 0.85–0.90; outside it, a typed `InvalidRetentionError` is thrown. Verify: unit tests at 0.84, 0.85, 0.90, 0.91.
- [ ] Prisma: `UserSrsParams` model plus an additive migration. `SrsCardState` gains `difficulty`, `elapsedDays`, `scheduledDays` with defaults; existing rows stay valid. `stabilityDays` is reused, not re-added. Verify: `prisma migrate` applies on a clean database and on the existing one.

### Rules

- Pure TypeScript; no Nest, Prisma or DOM imports inside `packages/srs-core`.
- Exact pin. A ts-fsrs bump is a parity event (story 45-02).
- Default weights are one shared set in `srs-core` (`DEFAULT_PARAMS`).
- `decision: recommendation taken, 2026-12-21` — pure-TypeScript `srs-core` over pinned ts-fsrs 5.4.1 (option A); default `requestRetention` 0.90; shared default weights, per-user row only after a fit or retention change.

## Verification

| Command | Result  |
| ------- | ------- |
| not run | planned |

## Status

- Commits: none yet.
- Not done / limitations: all of it; the story has not started.
