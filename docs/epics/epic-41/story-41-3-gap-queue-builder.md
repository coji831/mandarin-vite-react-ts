---
purpose: "Story 41-3 — Four-tier gap queue builder with recognition lock and daily cap (backend, pure)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-3: Gap queue builder

**Status:** planned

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

| Command                                  | Result |
| ---------------------------------------- | ------ |
| `npx vitest run` on the builder test (apps/backend) | — |

## Status

- Commits: none yet.
- Not done / limitations: Tier 3 linkage path to be recorded at build (entityId path recommended).
