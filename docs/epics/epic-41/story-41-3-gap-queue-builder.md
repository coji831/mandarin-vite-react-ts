---
purpose: "Story 41-3 — Four-tier gap queue builder with recognition lock and daily cap (backend, pure)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 41-3: Gap queue builder

**Status:** completed

## Requirement

**As a** learner, **I want** my missing work sequenced as a queue, **so that** it is never a wall of 300 writing cards.

Pure builder: four tiers in the technical spec's order, Tier 2 locked until recognition passes, cap 10 per day.

### Acceptance criteria

- [ ] Order is Tier 1 recognition, Tier 2 handwriting subset, Tier 3 grammar, Tier 4 unseen HSK vocabulary.
- [ ] Tier 2 includes only items with `is_hsk_handwriting_subset == true` (PS-04); non-subset items never appear.
- [ ] Tier 3 includes grammar examples only from `audio_spoken` mastered items (PS-06).
- [ ] AC3: a queue built from a zero-recognition profile contains no Tier 2 item with `unlock_status = active`.
- [ ] AC4: the queue for day one contains at most 10 items.
- [ ] Tier 3 item resolution is recorded in this doc's Status: either `GrammarExample.segments[].entityId` (recommended default, no column) or a new `required_item_ids` column.

### Rules

- Tier 2 unlock is `studyCount > 0` on `digital_recognition` (README decision), not `isMastered`.
- The builder reads, it never writes.

## Verification

| Command                                            | Result                                                   |
| -------------------------------------------------- | -------------------------------------------------------- |
| `npx vitest run src/modules/bridge` (apps/backend) | 17 passed (2 files; builder 11 tests, calculator 6)      |
| `npm run lint`                                     | 0 errors, 30 warnings (none in touched files)            |
| `npm run build`                                    | built (frontend and backend)                             |
| `npm test` (changed scope)                         | 82 passed (shared-utils)                                 |
| `npm run format:check`                             | red: 8 epic-41 docs from 688de14a, not in known-failures |

## Status

- Commits: none yet (held: gate 1 red on docs outside this story; see Verification).
- Tier 3 linkage: `GrammarExample.segments[].entityId` path taken (no column). An example qualifies when every entity segment (`entityType` + `entityId`) maps to an `audio_spoken` mastered row (`getStudiedSet` with `masteredOnly`). No `required_item_ids` column was added; `schema.prisma` and migrations are untouched.
- Tier 2 locked rows are emitted `locked_pending_recognition` (not omitted), so 41-5 can return `BRIDGE_TIER_LOCKED` for them.
- Not done / limitations: the queue is built as a single day-one list capped at 10; multi-day scheduling (`scheduled_day_offset` > 0) belongs to 41-6.
