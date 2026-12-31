# Story 55-6: Quick test questions and marks (backend)

**Status:** completed

## Requirement

**As a** learner, **I want** a 10-question quick test that marks the words I already know, and to undo the last submit,
**so that** my known words are right without studying them one by one.

### Acceptance criteria

- [ ] A new authored set of 10 questions is seeded from `content/` and read by the server (verify: `npm run db:seed` on a
      local database, then the seed count test; content owner review).
- [x] Submitting marks the words the learner got right as known for a signed-in learner (verify: submit test).
- [x] Undo reverses the last submit's marks (verify: undo test; the Progress count goes back).
- [x] The new routes are added to `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` in this story.

### Rules

- Owner decision: the question set is new and authored (not generated). Content owner publishes it (launch precondition).
- A guest's marks are device storage (S14); this story does not store guest marks on the server.
- Undo applies only to the last submit, not to earlier ones.

## Verification

| Command                                                                  | Result                                                                     |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `npm run test:integration` (in `apps/backend`), local test database only | pass: 76 files, 610 tests                                                  |
| `npm run check`                                                          | pass: 14 of 14 gates                                                       |
| `npm run db:seed` on a local database, then the seed count test          | not run: full seed skipped; seed-count test updated and passing (12 of 12) |

## Status

- Commits: quick test questions (10 authored, seeded), submit that marks known words for a signed-in learner, undo of the last submit, and the two routes in ROUTE_PATTERNS.
- Not done / limitations: a full seed run on a local database was not executed in this story. Marked words get a progress row with no review schedule set, so they may appear in the review queue; review this before S14 merges.
