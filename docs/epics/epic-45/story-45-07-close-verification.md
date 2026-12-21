---
purpose: "Story 45-07 — close verification artifact for epic 45: parity evidence, Tier 1 and Tier 2 gate results"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 45-07: Close verification

**Status:** planned

## Requirement

**As a** reviewer, **I want** one record of the parity evidence and the gate results at close, **so that** the epic's ACs can be checked without re-running the work.

Context: the close record is written at `epic-close`; the verification artifact follows the existing `verification-artifact-<epic>-<story>.md` naming.

### Acceptance criteria

- [ ] A verification artifact `docs/epics/epic-45/verification-artifact-45-07.md` records the parity suite result in both workspaces. Verify: artifact lists the run output.
- [ ] Tier 1 and Tier 2 results are recorded (gates from `quality-gates`). Verify: each row has a command and a result.
- [ ] The README AC boxes match the delivered ACs; undelivered ACs stay unticked and name their deferral. Verify: truth-check at close.

### Rules

- Run gates through `npm run logs:capture` so the raw output lands under `logs/`.
- Counts in the artifact are measured at close, not carried forward.

## Verification

| Command | Result  |
| ------- | ------- |
| not run | planned |

## Status

- Commits: none yet.
- Not done / limitations: all of it; the story has not started.
