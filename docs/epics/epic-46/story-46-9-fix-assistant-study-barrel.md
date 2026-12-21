---
purpose: "Story 46-9 - gate 12 MEDIUM finding, deep import of StudyQueueRepository in assistant.module.ts"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-9: Fix: assistant imports study through the barrel (BE)

**Status:** completed

## Requirement

**As a** maintainer, **I want** the assistant module to import the study repository through the study module barrel, **so that** module boundaries hold.

Carried from Epic 44 gate 12: `apps/backend/src/modules/assistant/nest/assistant.module.ts:38` imports `../../study/repositories/StudyQueueRepository.js` directly; `study/index.ts` does not export it yet.

### Acceptance criteria

- [x] `study/index.ts` exports `StudyQueueRepository` and the assistant module imports from the barrel. Verify: grep shows no deep `study/` import in `assistant/`.
- [x] Backend tests and the architecture-boundary gate stay green. Verify: `npm test`, gate run.

### Rules

- Behaviour unchanged; import path only.

## Verification

| Command                                                            | Result                              |
| ------------------------------------------------------------------ | ----------------------------------- |
| `grep -rn "study/repositories" apps/backend/src/modules/assistant` | no matches                          |
| `npm run format:check` (1)                                         | pass                                |
| `npm run lint` (2)                                                 | 0 errors (32 pre-existing warnings) |
| `npm run build` (4)                                                | exit 0                              |
| `npm test` (5)                                                     | exit 0                              |
| `npm run check:module-boundaries`                                  | clean                               |
| `npm run check:commit-message` (21)                                | pass after commit                   |

## Status

- Commits: see `npm run epic:close`.
- Not done / limitations: none.
