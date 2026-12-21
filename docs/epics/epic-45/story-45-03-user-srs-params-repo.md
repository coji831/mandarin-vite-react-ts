---
purpose: "Story 45-03 — UserSrsParams repository with read-on-schedule and default fallback; a bad row falls back to defaults and logs"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 45-03: `UserSrsParams` repository and fallback

**Status:** completed

## Requirement

**As a** learner, **I want** my scheduling to use my own FSRS parameters when they exist, **so that** a fitted or retention-tuned schedule is applied, and a missing or broken row never blocks a review.

Context: depends on 45-01 (model) and feeds 45-04 (scheduler) and 45-05 (fitting writes).

### Acceptance criteria

- [ ] A repository reads `UserSrsParams` by user on every schedule call; the write path is used only by the fitting job and by a retention change. Verify: repository tests.
- [ ] No row means `DEFAULT_PARAMS` from `srs-core`; no per-user row is written at creation. Verify: test with no row asserts no insert.
- [ ] A row that fails validation (`requestRetention` outside 0.85–0.90, weight count not 21, non-finite weight) falls back to defaults and logs a warning. Verify: three bad-row tests; the log line is asserted.

### Rules

- `decision: recommendation taken, 2026-12-21` — a per-user row is written only after a fit or a retention change.
- The repository is the only Prisma caller for this model; no component or hook touches it.

## Verification

| Command                                                                                                      | Result                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/review/repositories/__tests__/UserSrsParamsRepository.test.ts` (in apps/backend) | 13 passed (missing row, valid row, guest, three bad-row cases with log asserted, retention and weight rejection on write, no-userId refusal) |
| `npm run typecheck --workspace=@mandarin/backend`                                                            | exit 0                                                                                                                                       |
| `npm run format:check`                                                                                       | exit 0                                                                                                                                       |
| `npm run lint`                                                                                               | exit 0 (0 errors, 32 warnings)                                                                                                               |
| `npm run build`                                                                                              | exit 0                                                                                                                                       |
| `npm test` (changed scope)                                                                                   | exit 0                                                                                                                                       |
| `npm run check:commit-message`                                                                               | exit 0                                                                                                                                       |
| `npm run test:parity`                                                                                        | exit 0 (srs-core 16, backend 82, frontend 8 parity cases)                                                                                    |

## Status

- Commits: the story's single commit (SHA derived at close).
- Landed: `UserSrsParamsRepository` (`findParams` read-on-schedule with defaults and bad-row warning; `saveRetention` and `saveFit` as the only write paths, both validated before any Prisma call), its unit tests, and the provider registration in `review.module.ts`.
- Not done / limitations: `ReviewService` is not changed (story 45-04 wires the schedule path). A database error other than a missing row propagates to the caller and is not swallowed. The `UserSrsParams` table has no `fittedAt` or `reviewCountAtFit` columns, so the fit write does not record them.
