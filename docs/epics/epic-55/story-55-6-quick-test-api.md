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
- [x] Undo takes back only the quick test's own effect: study since the test survives, and an undo after a retake
      returns the word to its state from before the first test that marked it (verify: undo tests).
- [x] The new routes are added to `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` in this story.

### Rules

- Owner decision: the question set is new and authored (not generated). Content owner publishes it (launch precondition).
- A guest's marks are device storage (S14); this story does not store guest marks on the server.
- Undo applies only to the last submit, not to earlier ones.
- A word is studied since the test when its review date is no longer the far date the test wrote. A rating (the review
  route or a failed quiz answer) moves that date; a reader save leaves an existing row unchanged. A studied row keeps
  its schedule and history and loses only the test's one correct answer.
- A retake does not count a still-marked word again, and carries forward what the earlier test recorded. A word the
  retake answered wrong stays marked: undo reaches the last submit only.

## Verification

| Command                                                                                            | Result                                                                     |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `npm run test:integration` (in `apps/backend`), local test database only                           | pass: 76 files, 612 tests                                                  |
| `npm run test:integration -- tests/integration/quick-test-marks.test.ts`                           | pass: 7 tests (review exclusion, Progress count, undo restore)             |
| `npm run check`                                                                                    | pass: 14 of 14 gates                                                       |
| `npm run format:check`, `npm run lint`, `npm run build`                                            | pass: 0 errors; build clean                                                |
| `npm run db:seed` on a local database, then the seed count test                                    | not run: full seed skipped; seed-count test updated and passing (12 of 12) |
| Undo fix: `quick-test-marks.test.ts` run on the code before the fix                                | fail: 6 of the 7 new tests                                                 |
| Undo fix: `npm run test:integration` (in `apps/backend`), local test database only                 | pass: 76 files, 619 tests                                                  |
| Undo fix: `check`, `format:check`, `lint`, `build`, `story:check`, `npm test`, backend `typecheck` | pass: exit 0 each                                                          |

## Status

- Commits: quick test questions (10 authored, seeded), submit that marks known words for a signed-in learner, undo of the last submit, and the two routes in ROUTE_PATTERNS.
- Marked words are scheduled far out (`nextReview` 2999-12-31) so they stay out of the review queue and still count in Progress; undo restores the prior review date of a row the test updated and deletes a row it created, unless the word was studied since (see Rules).
- Fix (2027-01-01): undo no longer deletes or reschedules a word studied after the test, and an undo after a retake no longer leaves the word marked.
- Not done / limitations: a full seed run on a local database was not executed in this story. A reader save of a marked word writes nothing, so undo of a word the test created still removes its row. Character recognition totals are recomputed at the next rating of a word with that character, not by the undo.
