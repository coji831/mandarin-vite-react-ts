---
purpose: "Story 47-11: committed verification artifact recording the retention definition, the taxonomy assertion, the empty-cohort test and the review_rating decision."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-11: Verification artifact

**Status:** completed

## Requirement

**As a** reviewer, **I want** one committed artifact that records the north-star definition and the proofs, **so that** the epic's close criteria are checkable without reading code.

Artifact: `docs/epics/epic-47/verification-artifact-47-1.md`, committed. Repo-root `verification-artifacts/` is gitignored and was rejected for this reason (see the epic README). Naming note: the decided path keeps the `47-1` suffix as recorded; flagged in the epic README open items.

### Acceptance criteria

- [x] Artifact records the week-2 retention definition (days 8 to 14 after `account_registered`).
- [x] Artifact records the taxonomy assertion result (47-2).
- [x] Artifact records the empty-cohort test result (47-4).
- [x] Artifact records the `review_rating` write-path decision (same-transaction, `ReviewService.ts:752`).

### Rules

- Epic close is a separate phase; this story does not close the epic.

## Verification

| Command                                                                                                                  | Result                                                              |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `npx vitest run src/modules/activity/__tests__/activity-taxonomy-assertion.test.ts src/modules/telemetry` (apps/backend) | pass, 10 files, 108 tests (taxonomy assertion 5/5 on its own)       |
| `npx prettier --check docs/epics/epic-47/verification-artifact-47-1.md`                                                  | pass, Prettier code style                                           |
| `npm run test:changed:backend`                                                                                           | not run as a script; the targeted vitest run above was used instead |
| Integration test `tests/integration/telemetry-read-adapters.test.ts` (needs `DATABASE_URL`, a disposable database)       | not run in this story; 47-3 recorded 8 passing on fixture rows      |
| `backend-audit` skill                                                                                                    | not run in this story                                               |

Correction (2026-12-22, test database): the integration row above needs `TEST_DATABASE_URL` (the Neon `test` branch, copied into `DATABASE_URL` by `tests/setup.ts`), not `DATABASE_URL`. It was not run in this story.

## Status

- Commits: this story's single commit (`docs(epic-47): verification artifact for telemetry and KPIs (story 47-11)`); the SHA is derived by `npm run epic:close`.
- Landed: `docs/epics/epic-47/verification-artifact-47-1.md`, with the week-2 retention definition, the taxonomy assertion, the empty-cohort test table, the `review_rating` same-transaction decision (`ReviewService.ts:752`), the known limitations, and the gate results.
- Not done / limitations: the Epic 32 correction for the stale post-commit `review_rating` text is owned by epic 32 and is not edited here. Epic close (Tier 2) is a separate phase.
