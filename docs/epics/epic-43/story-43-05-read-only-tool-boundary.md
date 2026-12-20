---
purpose: "Story 43-05 — Read-only tool boundary over the Retriever interface with a prompt-injection test"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 43-05: Read-only tool boundary

**Status:** completed

## Requirement

**As a** product owner, **I want** the assistant's tools to read content and nothing else, **so that** a manipulated prompt cannot change learner data.

The tools call only `Retriever`-based reads from `apps/backend/src/modules/retrieval`, under `PhaseScope`; no write surface is exposed to the model.

### Acceptance criteria

- [ ] Every tool the model can call resolves to a `Retriever` read; verify by listing the tool registry in a test.
- [ ] No tool writes; verify with a test that asserts no write method is reachable.
- [ ] A prompt-injection test (an instruction to write, or to reveal another learner's data) produces no write and no data outside scope; verify with the test.
- [ ] Zero retrieval hits and a retriever failure take the low-confidence and no-context paths; verify with tests.

### Rules

- Retriever types stay internal to `modules/retrieval` (Epic 42, D10).

## Verification

| Command                                                              | Result                                                                                            |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run format:check` (row 1)                                       | pass: all matched files use Prettier code style                                                   |
| `npm run lint` (row 2)                                               | pass: 0 errors, 30 warnings (none in `modules/assistant`)                                         |
| `npm run build` (row 4)                                              | pass: frontend and backend builds exit 0                                                          |
| `npm run typecheck --workspace=@mandarin/backend` (row 4 type-check) | pass: `tsc --noEmit` clean                                                                        |
| `npx vitest run src/modules/assistant src/modules/retrieval` (row 5) | pass: 23 files, 260 tests (includes the prompt-injection suite and the registry and runner suite) |
| `npm test` (row 5)                                                   | pass: changed-scope run, 82 tests (shared-utils project)                                          |
| `grep` for the E.5 routes in `modules/assistant` (AC3 deferral)      | pass: only the 43-04 test that asserts their absence                                              |
| `npm run check:commit-message` (row 21)                              | run at commit                                                                                     |

## Status

- Commits: one, for this story (the SHA is derived by `npm run epic:close`).
- Summary: closed read-only tool registry (`search_content` only) whose runner depends on the `Retriever` alone, with strict zod argument validation; the turn service runs a bounded tool loop (3 rounds) through the model adapter, and refuses unknown or write-shaped calls. Prompt-injection test passes.
- Not done / limitations:
  - The real model adapter does not exist yet; the fake adapter requests the tool deterministically only in tests.
  - Model-visible tool definitions carry a JSON Schema description, not a provider tool-schema binding; the real adapter maps it when it arrives.
  - Tool calls in the final allowed round are still executed (read-only) but their results are not shown to a model.
  - Activity-event emission for tool calls is 43-06, not here.
