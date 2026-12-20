---
purpose: "Story 41-9 — Verification artifact: Month-4 simulation, zero-duplicate, lock evidence and degradation test"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-9: Verification artifact

**Status:** planned

## Requirement

**As a** closer of this epic, **I want** one record of the switch's evidence, **so that** the close does not rely on memory.

Runs last. Writes the structured record `verification-artifacts/test-report-41-9.md`, following the existing `<type>-<epic>-<story>.<ext>` naming.

### Acceptance criteria

- [ ] AC1: Month-4 simulation (300 mastered `audio_spoken` words) switches with zero duplicate lexical rows and 100% `audio_spoken` retained.
- [ ] AC9 and AC10 evidence: row counts for `BridgeQueueItem` and `PathTransitionEvent`, and the replay result.
- [ ] AC8 evidence: the `BRIDGE_TIER_LOCKED` response for a locked Tier 2 item.
- [ ] AC6 evidence: the degradation-path test lands on manual placement with the stated reason.

### Rules

- Results are measured at close, never carried forward. Raw output goes to `logs/` via `npm run logs:capture`.

## Verification

| Command                                     | Result |
| ------------------------------------------- | ------ |
| `npx vitest run` (apps/backend, simulation) | —      |

## Status

- Commits: none yet.
- Not done / limitations: none planned.
