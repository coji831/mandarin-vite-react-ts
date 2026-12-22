---
purpose: "Story 47-2: assertion that no feature writes an event type outside ACTIVITY_EVENT_TYPES, and that the two withdrawn names are absent from all queries."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-2: Taxonomy assertion

**Status:** completed

## Requirement

**As a** maintainer, **I want** a test that fails when any feature writes an event type outside the taxonomy, **so that** the metric queries cannot drift from the single write path.

Five named members are present: `account_registered`, `speaking_session_logged`, `speaking_zero_output_flagged`, `review_rating`, `pinyin_reveal_logged`. The withdrawn names `track_preference_selected` and `track_switch_intent` are absent from all queries.

### Acceptance criteria

- [x] Test asserts no feature writes an event type outside `ACTIVITY_EVENT_TYPES` (`packages/shared-types/src/index.ts`).
- [x] Test asserts the five named members are present.
- [x] Test asserts the two withdrawn names appear in no metric query.

### Rules

- Read the taxonomy from `apps/backend/src/modules/activity/schemas/activity-event.schema.ts`; do not copy the list.

## Verification

| Command                                                                                                      | Result                                                                                                         |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `npm run format:check`                                                                                       | pass (all matched files use Prettier code style)                                                               |
| `npm run lint`                                                                                               | pass (0 errors; 32 pre-existing warnings, none in the new file)                                                |
| `npm run build`                                                                                              | pass (exit 0)                                                                                                  |
| `npm test`                                                                                                   | pass (changed scope: 16 tests in `packages/srs-core`; the new file runs via the backend project, see next row) |
| `npm run test:changed:backend`                                                                               | pass (5 of 5 in `activity-taxonomy-assertion.test.ts`)                                                         |
| `npm run check:commit-message`                                                                               | pass (checked commits follow the template)                                                                     |
| Mutation check: a temporary `type: "track_switch_intent"` write under `src/modules/telemetry/`, then removed | fails 2 tests as intended (write-site scan and telemetry-query scan)                                           |

## Status

- Commits: one story commit on `epic-47-telemetry-kpis` (`test(epic-47): activity taxonomy assertion (story 47-2)`).
- Landed: `apps/backend/src/modules/activity/__tests__/activity-taxonomy-assertion.test.ts`. It reads the union from `activityEventSchema` and `ACTIVITY_EVENT_TYPES`, scans production backend source for `type: "<snake_case>"` writes, checks the five named members, and checks the two withdrawn names against the union and `src/modules/telemetry`.
- Not done / limitations: the write-site scan matches string literals of the form `type: "x_y"`; it does not follow a type held in a variable or built dynamically. The telemetry query scan covers the two current telemetry files; the metric queries land in 47-3 and are covered by the same scan once present. No write path or union was changed.
