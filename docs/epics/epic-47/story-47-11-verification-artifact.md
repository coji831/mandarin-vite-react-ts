---
purpose: "Story 47-11: committed verification artifact recording the retention definition, the taxonomy assertion, the empty-cohort test and the review_rating decision."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-11: Verification artifact

**Status:** planned

## Requirement

**As a** reviewer, **I want** one committed artifact that records the north-star definition and the proofs, **so that** the epic's close criteria are checkable without reading code.

Artifact: `docs/epics/epic-47/verification-artifact-47-1.md`, committed. Repo-root `verification-artifacts/` is gitignored and was rejected for this reason (see the epic README). Naming note: the decided path keeps the `47-1` suffix as recorded; flagged in the epic README open items.

### Acceptance criteria

- [ ] Artifact records the week-2 retention definition (days 8 to 14 after `account_registered`).
- [ ] Artifact records the taxonomy assertion result (47-2).
- [ ] Artifact records the empty-cohort test result (47-4).
- [ ] Artifact records the `review_rating` write-path decision (same-transaction, `ReviewService.ts:752`).

### Rules

- Epic close is a separate phase; this story does not close the epic.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
