---
purpose: "Story 44-01 — Per-user studied-row loader that feeds getStudiedSet, the Guardian whitelist"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 44-01: Studied-row loader

**Status:** completed

## Requirement

**As a** content Guardian, **I want** the learner's studied set read once per request, **so that** the vocab whitelist is the learner's own studied items and nothing else.

`getStudiedSet` is Epic 35's and is imported, never redeclared. `LearnerContextRepository.listStudyRows` (Epic 43-04) already reads the rows, so this story may reduce to exposing that read.

### Acceptance criteria

- [x] A studied-set read returns `getStudiedSet(rows)` for the learner; verify with a unit test.
- [x] A guest owner returns an empty set without a database read; verify with a unit test.
- [x] No new SRS query is added outside the study module's reviewed read; verify by grep.

### Rules

- Import `getStudiedSet` from `@mandarin/shared-constants`; keys are `${itemType}:${itemId}`.
- Confirm the `itemType` vocabulary in this story. Decide the owner module here (default: reuse the assistant `LearnerContextRepository` read).

## Verification

| Command                                                                                                             | Result                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npx vitest run --root apps/backend apps/backend/src/modules/assistant/services/__tests__/StudiedSetLoader.test.ts` | 6 of 6 pass (studied keys, cold start, guest no-read, blank ids, source failure)                                |
| `npm run test:full`                                                                                                 | pass: 264 + 263 files, 2765 + 2060 tests                                                                        |
| `npm run typecheck --workspace=@mandarin/backend`                                                                   | exit 0                                                                                                          |
| `npm run build`                                                                                                     | exit 0                                                                                                          |
| `npm run check:module-boundaries`                                                                                   | pass                                                                                                            |
| `grep` for a redeclared `getStudiedSet` in `apps/backend/src`                                                       | none (import only)                                                                                              |
| `npm run lint`                                                                                                      | 0 errors (30 pre-existing warnings)                                                                             |
| `npm run lint:css --workspace=@mandarin/frontend`                                                                   | 0 errors (6 pre-existing warnings)                                                                              |
| `npm run format:check`                                                                                              | this story's files clean; 8 other `docs/epics/epic-44/*.md` from the plan pack fail (pre-existing, not touched) |

## Status

- Commits: the 44-01 commit (`feat(epic-44): per-user studied-row loader for the whitelist (44-01)`); SHA derived at close.
- Landed: `StudiedSetLoader` (`apps/backend/src/modules/assistant/services/StudiedSetLoader.ts`) reads study rows through the injected `LearnerStudyRowSource` (the existing `LearnerContextRepository.listStudyRows`, no new query) and returns `getStudiedSet(rows)`. A guest owner returns an empty set with no read; a blank `userId` or `guestKey` throws. Unit tests in `services/__tests__/StudiedSetLoader.test.ts`.
- Decision: owner module is the assistant `LearnerContextRepository` read (default taken). The loader returns the full `${itemType}:${itemId}` set; 44-02 selects the `word:` keys for the vocab whitelist.
- Not done / limitations: the loader is not yet registered as a Nest provider (44-02 wires it with the Guardian). The `itemType` vocabulary is confirmed only for `word` (vocab rows); `vocab` and `vocabulary` literals appear in backend source but are not confirmed as study-row itemTypes, and 44-02 must settle them before the whitelist is used.
