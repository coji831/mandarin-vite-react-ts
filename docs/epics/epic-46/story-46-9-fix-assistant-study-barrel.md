---
purpose: "Story 46-9 - gate 12 MEDIUM finding, deep import of StudyQueueRepository in assistant.module.ts"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-9: Fix: assistant imports study through the barrel (BE)

**Status:** planned

## Requirement

**As a** maintainer, **I want** the assistant module to import the study repository through the study module barrel, **so that** module boundaries hold.

Carried from Epic 44 gate 12: `apps/backend/src/modules/assistant/nest/assistant.module.ts:38` imports `../../study/repositories/StudyQueueRepository.js` directly; `study/index.ts` does not export it yet.

### Acceptance criteria

- [ ] `study/index.ts` exports `StudyQueueRepository` and the assistant module imports from the barrel. Verify: grep shows no deep `study/` import in `assistant/`.
- [ ] Backend tests and the architecture-boundary gate stay green. Verify: `npm test`, gate run.

### Rules

- Behaviour unchanged; import path only.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
