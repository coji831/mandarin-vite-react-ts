---
purpose: "Story 46-10 - gate 12 MEDIUM finding, Guardian does not check item text and nothing enforces targetCount or focus"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-10: Fix: Guardian enforces studied vocab, targetCount and focus (BE)

**Status:** completed

## Requirement

**As a** learner, **I want** generated content to use only vocabulary I have studied and honour the requested count and focus, **so that** the output matches the request.

Carried from Epic 44 gate 12 (`GenerateContentService.ts:174-177`, `types/guardian.ts:179-234`): the Guardian checks `contentId` membership only, not that the item text uses studied vocab, and after generation nothing enforces `targetCount` or `focus`. Epic 46 AC4 consumes the Guardian, so it is fixed here.

### Acceptance criteria

- [x] Guardian rejects an item whose text contains vocabulary outside the studied set (new violation code `text_not_studied`). Verify: unit test.
- [x] After generation the service enforces `targetCount` (exact or a stated floor; v1 is exact) and `focus`; a miss retries within the existing attempt budget then fails closed. Verify: unit tests.
- [x] Existing Made-for-You behaviour and tests stay green. Verify: `npm test`.

### Rules

- Fail closed: no unvalidated content is returned.
- Edge: empty studied set already throws `ContentStudiedSetEmptyError`; unchanged.

## Verification

| Command                                                                                                                    | Result                                            |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `npx vitest run src/modules/assistant src/prompts src/nest/guards/__tests__/optional-auth-coverage.test.ts` (apps/backend) | 36 files, 465 tests passed (449 before, 16 added) |
| `npm run format:check` (gate 1)                                                                                            | pass                                              |
| `npm run lint` (gate 2)                                                                                                    | 0 errors                                          |
| `npm run build` (gate 4)                                                                                                   | pass (exit 0); backend typecheck also pass        |
| `npm test` (gate 5)                                                                                                        | pass (changed scope)                              |
| `npm run check:commit-message` (gate 21)                                                                                   | pass (after commit)                               |

## Status

- Commits: see `git log` for the `fix(epic-46)` commit.
- Not done / limitations: the text check is character level (each Han character must occur in a studied word's `simplified`), so a sentence using a studied character in an unstudied compound still passes.
