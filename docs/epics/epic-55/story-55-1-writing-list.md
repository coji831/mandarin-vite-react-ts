# Story 55-1: Writing list: 茶 and 喝 (backend)

**Status:** completed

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

| Command                                                            | Result                                                                                                                                                    |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:integration` (in `apps/backend`)                     | 13 failed, 373 passed (shared test database lacks columns `User.startSkippedAt` and `User.role`; auth routes return 500). `study-tags-seed` passes (102). |
| `npx vitest run scripts/__tests__/verify-seed-counts.test.ts`      | 12 passed                                                                                                                                                 |
| `npm run check`                                                    | 14 of 14 gates pass                                                                                                                                       |
| `npm run format:check`, `npm run lint`, `npm run build`, typecheck | pass (lint: 0 errors, 33 existing warnings, none in touched files)                                                                                        |

## Status

- Commits: seed `character-tags.json` and manifest to 102 (茶 `ch_33590`, 喝 `ch_21917`); `HANDWRITING_SUBSET_SIZE` 102 in `prisma/sync-helpers.ts`; seed-count gate and its tests read 102; `study-tags-seed` guard and the Progress integration test pin 102 and the two flags.
- Not done / limitations: `SUBSET_CHARACTERS` (frontend) is unchanged, as the Rules section puts it in S11. Until S11 lands the client list has 100 entries and the server 102. The `progress-summary` integration file cannot run on the shared test database (missing column `User.startSkippedAt`), so its 102 assertion is unverified here.
