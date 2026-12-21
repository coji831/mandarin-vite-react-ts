---
purpose: "Story 45-07 — close verification artifact for epic 45: parity evidence, Tier 1 and Tier 2 gate results"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 45-07: Close verification

**Status:** completed

## Requirement

**As a** reviewer, **I want** one record of the parity evidence and the gate results at close, **so that** the epic's ACs can be checked without re-running the work.

Context: the close record is written at `epic-close`; the verification artifact follows the existing `verification-artifact-<epic>-<story>.md` naming.

### Acceptance criteria

- [x] A verification artifact `docs/epics/epic-45/verification-artifact-45-07.md` records the parity suite result in both workspaces. Verify: artifact lists the run output.
- [x] Tier 1 and Tier 2 results are recorded (gates from `quality-gates`). Verify: each row has a command and a result.
- [x] The README AC boxes match the delivered ACs; undelivered ACs stay unticked and name their deferral. Verify: truth-check at close.

### Rules

- Run gates through `npm run logs:capture` so the raw output lands under `logs/`.
- Counts in the artifact are measured at close, not carried forward.

## Verification

| Command                                                          | Result                                         |
| ---------------------------------------------------------------- | ---------------------------------------------- |
| `npm run test:parity`                                            | exit 0; backend 8/8, frontend 8/8              |
| `npm run test:full --workspace=@mandarin/backend`                | exit 0; 286 files, 3012 tests                  |
| `npm run test:full --workspace=@mandarin/frontend`               | exit 0; 270 files, 2120 tests                  |
| `npm run check:doc-links`, `check:spine-parity`, `check:closure` | exit 0 each                                    |
| `npm run epic:close`                                             | 2 findings on epic 45: gates 11 and 12 not run |

Full table and named gaps: [verification-artifact-45-07.md](verification-artifact-45-07.md) and the [epic 45 README](README.md#verification-at-close).

## Status

- Commit: this close commit (`docs(epic-45): close record, completed-with-gaps`).
- Landed: the verification artifact `verification-artifact-45-07.md`, the gate record in the epic README, and the AC reconciliation.
- Not done / limitations: gates 11 and 12 were not run, so the epic close check still reports them. The other Tier 2 rows not run are listed in the README. The gaps recorded in the README are not closed by this story.
