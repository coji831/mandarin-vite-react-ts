# Story 55-6: Quick test questions and marks (backend)

**Status:** planned

## Requirement

**As a** learner, **I want** a 10-question quick test that marks the words I already know, and to undo the last submit,
**so that** my known words are right without studying them one by one.

### Acceptance criteria

- [ ] A new authored set of 10 questions is seeded from `content/` and read by the server (verify: `npm run db:seed` on a
      local database, then the seed count test; content owner review).
- [ ] Submitting marks the words the learner got right as known for a signed-in learner (verify: submit test).
- [ ] Undo reverses the last submit's marks (verify: undo test; the Progress count goes back).
- [ ] The new routes are added to `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` in this story.

### Rules

- Owner decision: the question set is new and authored (not generated). Content owner publishes it (launch precondition).
- A guest's marks are device storage (S14); this story does not store guest marks on the server.
- Undo applies only to the last submit, not to earlier ones.

## Verification

| Command                                        | Result                                 |
| ---------------------------------------------- | -------------------------------------- |
| `npm run test:integration` (in `apps/backend`) | <pass, or the key line of the failure> |
| `npm run check`                                | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
