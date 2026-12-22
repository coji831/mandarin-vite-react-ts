---
purpose: "Story 47-2: assertion that no feature writes an event type outside ACTIVITY_EVENT_TYPES, and that the two withdrawn names are absent from all queries."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-2: Taxonomy assertion

**Status:** planned

## Requirement

**As a** maintainer, **I want** a test that fails when any feature writes an event type outside the taxonomy, **so that** the metric queries cannot drift from the single write path.

Five named members are present: `account_registered`, `speaking_session_logged`, `speaking_zero_output_flagged`, `review_rating`, `pinyin_reveal_logged`. The withdrawn names `track_preference_selected` and `track_switch_intent` are absent from all queries.

### Acceptance criteria

- [ ] Test asserts no feature writes an event type outside `ACTIVITY_EVENT_TYPES` (`packages/shared-types/src/index.ts`).
- [ ] Test asserts the five named members are present.
- [ ] Test asserts the two withdrawn names appear in no metric query.

### Rules

- Read the taxonomy from `apps/backend/src/modules/activity/schemas/activity-event.schema.ts`; do not copy the list.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
