---
purpose: "Story 46-10 - gate 12 MEDIUM finding, Guardian does not check item text and nothing enforces targetCount or focus"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-10: Fix: Guardian enforces studied vocab, targetCount and focus (BE)

**Status:** planned

## Requirement

**As a** learner, **I want** generated content to use only vocabulary I have studied and honour the requested count and focus, **so that** the output matches the request.

Carried from Epic 44 gate 12 (`GenerateContentService.ts:174-177`, `types/guardian.ts:179-234`): the Guardian checks `contentId` membership only, not that the item text uses studied vocab, and after generation nothing enforces `targetCount` or `focus`. Epic 46 AC4 consumes the Guardian, so it is fixed here.

### Acceptance criteria

- [ ] Guardian rejects an item whose text contains vocabulary outside the studied set (new violation code). Verify: unit test.
- [ ] After generation the service enforces `targetCount` (exact or a stated floor) and `focus`; a miss retries within the existing attempt budget then fails closed. Verify: unit tests.
- [ ] Existing Made-for-You behaviour and tests stay green. Verify: `npm test`.

### Rules

- Fail closed: no unvalidated content is returned.
- Edge: empty studied set already throws `ContentStudiedSetEmptyError`; unchanged.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
