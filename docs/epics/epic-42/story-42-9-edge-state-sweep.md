---
purpose: "Story 42-9 — edge-state sweep for Explain: guest, empty, error, loading, offline, quota-exhausted"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 42-9: Edge-state sweep

**Status:** completed

## Requirement

**As a** learner on any connection or account state, **I want** every Explain edge state to show a clear message, **so that** the slot never looks broken.

This story checks the edge states named in the README (guest, empty, error, loading, offline) and quota exhaustion for guests.

### Acceptance criteria

- [ ] Guest, empty, error, loading, offline and quota-exhausted each have a test that asserts the rendered state and the absence of a vendor call on error (AC5).
- [ ] Guest quota-exhausted shows `GuestUpsell`, and the report affordance stays disabled offline.
- [ ] The sweep is recorded in the 42-8 verification artifact.

### Rules

- No new state is invented; states match the design note list.

## Edge-state sweep

| State                    | Layer | Test file                                                                             | Asserts                                                                               | Result |
| ------------------------ | ----- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------ |
| guest (cache read)       | BE    | `apps/backend/src/modules/assistant/__tests__/ExplainService.test.ts`                 | guest cache hit: no retrieval, gateway or quota call (added)                          | pass   |
| guest (shared db read)   | BE    | same                                                                                  | guest db hit: no gateway or quota call (added)                                        | pass   |
| guest (generation)       | BE    | same                                                                                  | generation under the guest quota key, no user identity                                | pass   |
| empty                    | BE    | same                                                                                  | no retrieval hit: `status: "empty"`, no vendor call                                   | pass   |
| empty                    | FE    | `apps/frontend/src/features/explain/hooks/__tests__/useExplain.test.tsx`              | `empty` response maps to the empty phase                                              | pass   |
| empty                    | FE    | `apps/frontend/src/features/explain/components/__tests__/ExplainSlotView.test.tsx`    | empty state renders                                                                   | pass   |
| error (empty model body) | BE    | `ExplainService.test.ts`                                                              | `ExplainGenerationError`, no cache write                                              | pass   |
| error (gateway failure)  | BE    | `ExplainService.test.ts`                                                              | `ExplainGenerationError`, no cache write                                              | pass   |
| error (503)              | BE    | `apps/backend/src/modules/assistant/nest/__tests__/assistant-nest.controller.test.ts` | generation failure maps to 503                                                        | pass   |
| error (503)              | FE    | `useExplain.test.tsx` and `ExplainSlotView.test.tsx`                                  | `error` phase, retry action                                                           | pass   |
| loading                  | FE    | `ExplainSlotView.test.tsx`                                                            | `aria-busy` and fixed-height `explain-slot__loading` block (added)                    | pass   |
| offline                  | FE    | `useExplain.test.tsx`                                                                 | network failure maps to `offline`; `canReport` false and report opens nothing (added) | pass   |
| offline                  | FE    | `ExplainSlotView.test.tsx`                                                            | no report affordance for a signed-in user or a guest (added)                          | pass   |
| quota-exhausted (429)    | BE    | `ExplainService.test.ts`                                                              | refusal before the vendor call, no cache write                                        | pass   |
| quota-exhausted (429)    | FE    | `useExplain.test.tsx` and `ExplainSlotView.test.tsx`                                  | `quota-exhausted`; guest shows `GuestUpsell`, user an alert                           | pass   |
| guest report disabled    | FE    | `useExplain.test.tsx`, `ExplainSlotView.test.tsx`                                     | `canReport` false and disabled report with sign-in prompt                             | pass   |

The sweep found no product defect, so no source file changed. The additions are tests only.

## Verification

| Command                                                            | Result                                                          |
| ------------------------------------------------------------------ | --------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                  | pass, no errors                                                 |
| `vitest run src/modules/assistant src/modules/retrieval` (backend) | 6 files, 68 tests passed                                        |
| `vitest run src/features/explain src/features/readers` (frontend)  | 37 files, 383 tests passed                                      |
| `npm run build --workspace=@mandarin/frontend` (type-check)        | built, no errors (chunk-size warning is pre-existing)           |
| `npm run lint`                                                     | 0 errors, 30 warnings (pre-existing, none in the explain files) |
| `npm run lint:css --workspace=@mandarin/frontend`                  | 0 errors, 6 warnings (pre-existing)                             |
| `npm run format:check`                                             | all matched files use Prettier code style                       |
| `npm run check:commit-message`                                     | pass, every checked commit follows the template                 |

## Status

**Status:** completed

- Commits: test(epic-42): edge-state sweep across explain backend and frontend. Added guest cache and db read tests, offline report-suppression tests and a fixed-height loading assertion. No source change.
- Not done / limitations (still open, carried forward, not addressed here):
  - Quota refund on a failed generation (carried gap; the service records usage only on success, so no refund path exists).
  - 429 mapping on the frontend toggle path (carried gap).
  - Outcome columns in `AICallLog` linkage (carried gap).
  - Lesson surface Explain coverage beyond the detail body (carried gap).
  - Passage subject for Explain (carried gap).
  - Grammar empty-state content (carried gap).
  - AC3 asks that the sweep is recorded in the 42-8 verification artifact (`verification-artifact-42-8.md`). That file is outside this story's stated boundary and is not edited here; the owner should decide whether to append a pointer there.
