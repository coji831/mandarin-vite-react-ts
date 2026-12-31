# Story 55-1: Writing list: 茶 and 喝 (backend)

**Status:** planned

## Requirement

**As a** learner writing HSK characters, **I want** 茶 and 喝 on the writing list, **so that** the write picks in the
wireframe can use them.

The list is one set read by both writing practice and Progress; this story changes it in one place for both.

### Acceptance criteria

- [ ] `Character.isHskHandwritingSubset` is true for 茶 and 喝 and for no other new character (verify: seed check
      `npm run test:integration` in `apps/backend` on a disposable database).
- [ ] Progress "Write" counts the 102-character list (verify: progress summary test in `apps/backend/src/modules/progress`).
- [ ] The seed-count expectation in `apps/backend/scripts/verify/verify-seed-counts.ts` reads 102 (verify: its test in
      `apps/backend/scripts/__tests__`).

### Rules

- The frontend `SUBSET_CHARACTERS` list changes in S11, not here; this story changes the seed and the server flag only,
  so the server and the client agree when S11 lands.
- Seed data is additive: no character is removed from the subset.

## Verification

| Command                                        | Result                                 |
| ---------------------------------------------- | -------------------------------------- |
| `npm run test:integration` (in `apps/backend`) | <pass, or the key line of the failure> |
| `npm run check`                                | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
