---
purpose: "Story 43-06 — Emit the four P6 conversation activity events and capture T20 conversation samples"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 43-06: Activity events and T20 sample capture

**Status:** planned

## Requirement

**As a** product owner, **I want** each conversation to leave the activity and sample records that RAG-1 needs, **so that** the FV14 decision can be measured.

The four P6 events come from Epic 32's `ActivityEvent` union: `conversation_started`, `conversation_turn`, `topic_coverage`, `vocab_produced`. T20 leg-1 sample capture follows Epic 32.

### Acceptance criteria

- [ ] Each of the four events is emitted at its point in the turn; verify with a test that reads the activity log.
- [ ] A T20 conversation sample is captured per turn; verify with a test.
- [ ] The T20 sample store is named once confirmed. It is unconfirmed beyond the tags (`docs/planning/epics/epic-32.md:80`, README open question 2).

### Rules

- Emits only the Epic 32 union. No new event type is declared here.

## Verification

| Command                               | Result            |
| ------------------------------------- | ----------------- |
| `quality-gates` Tier 1 (rows 1-5, 21) | not run — planned |

## Status

- Commits: none yet.
- Not done / limitations: all. Depends on 43-01 and on the T20 store question being answered.
