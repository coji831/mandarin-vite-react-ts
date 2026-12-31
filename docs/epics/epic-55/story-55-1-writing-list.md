# Story 55-1: Writing list: 茶 and 喝 (backend)

**Status:** completed

## Requirement

**As a** learner writing HSK characters, **I want** 茶 and 喝 on the writing list, **so that** the write picks in the
wireframe can use them.

The list is one set read by both writing practice and Progress; this story changes it in one place for both.

### Acceptance criteria

- [ ] `Character.isHskHandwritingSubset` is true for 茶 and 喝 and for no other new character (verify: seed check
      `npm run test:integration` in `apps/backend` on a disposable database).
- [ ] Progress "Write" counts 74 of the 102 flagged characters, the ones that are also HSK level 1 (verify: progress summary test in `apps/backend/src/modules/progress`).
- [ ] The seed-count expectation in `apps/backend/scripts/verify/verify-seed-counts.ts` reads 102 (verify: its test in
      `apps/backend/scripts/__tests__`).

### Rules

- The frontend `SUBSET_CHARACTERS` list changes in S11, not here; this story changes the seed and the server flag only,
  so the server and the client agree when S11 lands.
- Seed data is additive: no character is removed from the subset.

## Verification

| Command                                                                                                                                                       | Result                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `npm run test:integration` (in `apps/backend`, local `app_test` on localhost:5434)                                                                            | 72 files, 584 tests pass                                           |
| `npx vitest run scripts/__tests__/verify-seed-counts.test.ts scripts/__tests__/tone-gate-drills-seed.test.ts`                                                 | 17 passed                                                          |
| `npx vitest run src/features/writing-practice` (frontend)                                                                                                     | 15 passed (includes `SubsetReachable`, 102)                        |
| `npm run format:check`, `npm run lint`, `npm run lint:css --workspace=@mandarin/frontend`, `npm run build`, `npm run typecheck --workspace=@mandarin/backend` | pass (lint: 0 errors, 33 existing warnings, none in touched files) |

## Status

- Commits: seed `character-tags.json` and manifest to 102 (茶 `ch_33590`, 喝 `ch_21917`); `HANDWRITING_SUBSET_SIZE` 102 in `prisma/sync-helpers.ts`; seed-count gate and its tests read 102; `study-tags-seed` guard and the Progress integration test pin 102 and the two flags.
- Repair (epic-55 fix commit): `SUBSET_CHARACTERS` (frontend) now includes 茶 and 喝, per the owner's binding decision, so the client and server lists agree at 102. The `progress-summary` guard pins 74, the HSK level 1 subset of the 102-character flag (Progress "Write" is level 1 by the Epic 53 spec). The 102 total stays asserted. `tone-gate-drills-seed` pins `character-tags.json` at 102 entries.
- Owner decision (2026-12-31): Progress "Write" counts only the flagged characters that are also HSK level 1, 74 of 102 (the 28 level-2-only characters stay out). This keeps the Epic 53 definition of Write as level 1. The AC above now reads 74 of 102.
- Not done: the frontend copy "Official HSK 1–2 Writing Subset: 100 chars" is unchanged and now reads 100 against a 102-character list; it belongs to S11.
