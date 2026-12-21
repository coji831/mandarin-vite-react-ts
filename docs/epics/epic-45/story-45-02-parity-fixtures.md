---
purpose: "Story 45-02 — fixed JSON parity fixtures for srs-core, one Vitest suite run by BE and FE with exact equality, and a new Tier 2 gate row added through add-a-gate"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 45-02: Parity fixtures and the Tier 2 gate

**Status:** planned

## Requirement

**As a** maintainer, **I want** fixed deterministic fixtures that both the backend and the frontend run through `srs-core`, **so that** a divergence between the two engines fails CI.

Context: the binding text's AC2 (T16 parity). The fixtures live in `packages/srs-core`; epic 32's own T16 anchor is separate and needs nothing from this story.

### Acceptance criteria

- [ ] Fixed JSON fixtures in `packages/srs-core` cover all four `SrsState` values, each rating (`again`, `good`, `easy`), lapses, and the `requestRetention` bounds. Verify: fixture file count and coverage listed in the test output.
- [ ] One Vitest suite imports the same fixtures and runs in both `apps/backend` and `apps/frontend`. Verify: both workspaces run the suite and pass.
- [ ] Comparison is exact equality on every output field, with `now` supplied by the fixture (server-anchored). Verify: a deliberately perturbed fixture fails the suite (checked once, then reverted).
- [ ] A new Tier 2 gate row is added with `add-a-gate` and runs in CI on every `srs-core` change. Verify: the gate's npm script runs locally and in the workflow.

### Rules

- `decision: recommendation taken, 2026-12-21` — exact-equality parity on same-engine fixtures (not tolerance-based).
- Fixtures are data; the suite never generates expected values from the code under test.
- The gate row goes in through `add-a-gate`, never a hand-edited gate list.

## Verification

| Command | Result  |
| ------- | ------- |
| not run | planned |

## Status

- Commits: none yet.
- Not done / limitations: all of it; the story has not started.
