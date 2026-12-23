---
purpose: "Story 48-9 - VER-02: carryover accuracy and lag-threshold audit over 16 simulated weeks, with the pivot telemetry results"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 48-9: VER-02 carryover audit

**Status:** completed

## Requirement

**As a** platform owner, **I want** the carryover maths and the pivot telemetry checked over a long simulated history, **so that** the launch gate VER-02 is evidence and not an assumption.

The carryover calculator is the pure function from epic 41 (story 41-2). The pivot telemetry is the 47 read path. Both run over seeded histories on the disposable `TEST_DATABASE_URL` (the Neon `test` branch).

### Acceptance criteria

- [x] The audit runs over at least 16 simulated weeks of seeded history (AC6). `apps/backend/tests/integration/ver02-carryover-audit.test.ts`: 20 learners, 16 weeks, 1,600 transitions, fixed seed 48009.
- [x] The carryover accuracy and the lag-threshold results are recorded with their counts (see the Results below).
- [x] The pivot telemetry results from the 47 read path are recorded (see the Results below).

### Rules

- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Design (architect decisions, 2026-12-23)

- **Simulation.** 20 learners, 16 weeks, 5 transitions per learner-week (1,600 in total). A deterministic mulberry32 PRNG with seed 48009 chooses each learner's 12-item pool and each transition. Nothing is random at run time.
- **Carryover oracle.** At every week-end checkpoint (320 learner-weeks) the production calculator (`computeCarryover` through `buildCarryoverInput`) is compared with an independent oracle. The oracle re-derives the five quantities from the raw transition log and does not call `isMastered`, `getStudiedSet` or the calculator. Expected mismatches: 0.
- **Weight.** The audit runs at the code default weight 1.0 (`CARRYOVER_WEIGHT_DEFAULT`). The stored weight row is not read. The weighted path is not audited here.
- **Database.** Used only for the pivot read: 20 fixture users, their `PhaseGate` rows and the word `audio_spoken` `SrsCardState` rows at week 16, then one call to `PivotLearnerStateReader.listFastCasualLearners()`. The fixture rows are deleted in `finally`.
- **Runtime budget.** 5 minutes on the test branch.

## Results (2026-12-23, test branch, verbatim from the run)

```
VER-02 simulation: learners 20, weeks 16, transitions 1600, seed 48009, carryover weight 1 (code default, stored weight not read)
VER-02 carryover accuracy: learner-week checkpoints 320, mismatched learner-weeks 0, mismatched fields 0
VER-02 carryover at week 16: carried audio 84, carried recognition 208 (sums over 20 learners)
VER-02 lag threshold: PIVOT_MASTERED_SPOKEN_MIN 300; learner-week checkpoints 320; mismatched checkpoints 0; max mastered spoken words in any learner-week 4; learners at or above threshold per week 0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
VER-02 pivot boundary mismatches (injected threshold = learner count): 0
VER-02 pivot read (47-12 path, one read): fixture learners found 20 of 20; mastered spoken words read 45 vs oracle 45; mastered-count mismatches 0; acknowledgment mismatches 0; db leg 513 ms
VER-02 in-memory audit runtime: 39 ms (budget 300000 ms)
```

A mutation check ran a temporary copy with the oracle's session floor changed from 2 to 3. It failed with 47 mismatched carryover fields, 37 mismatched lag checkpoints and 3 failed tests, which shows the oracle can detect a wrong calculation. The copy was deleted.

## Verification

| Command                                                                                                                                                 | Result                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/ver02-carryover-audit.test.ts` (apps/backend, test branch) | `Test Files 1 passed (1)`, `Tests 5 passed (5)`, 0 skipped                                                                      |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend, full suite, after 48-10 was added)                                                       | `Test Files 62 passed (62)`, `Tests 536 passed (536)`, 0 skipped (the log prints no skipped count)                              |
| `npm run typecheck` (apps/backend)                                                                                                                      | exit 0, no errors printed (`tsc --noEmit` covers `src/` only)                                                                   |
| `npm run lint` (apps/backend)                                                                                                                           | exit 0 (`eslint .`). The ESLint config does not cover `tests/`, so the new test files are not linted by this gate               |
| `npx tsc` over the three new test files with a scratch config (not a repo gate)                                                                         | zero errors in the new files                                                                                                    |
| `npm run format:check` (root)                                                                                                                           | see the 48-10 record (the same run); `story-48-7-e2e-suite.md` had one table-padding line that Prettier fixed (formatting only) |

## Narrowings (recorded 2026-12-23)

- **Stored weight not audited.** The run is at weight 1.0, the code default, as the architect set. The stored carryover weight row is not read, so the weighted path (`Math.round(raw * weight)` with weight other than 1.0) is not audited here.
- **Synthetic learners.** The audit proves the maths and the telemetry read path. It does not measure accuracy for real learners.
- **Lag threshold ratified (architect, 2026-12-23).** Read as the Epic 40 pivot trigger, `PIVOT_MASTERED_SPOKEN_MIN` 300. The maximum is 4 mastered words, so the reached branch is not exercised at this volume. The audit proves production and oracle agree at all 320 checkpoints and the `>=` boundary at injected thresholds. The real 299/300 boundary is in `apps/backend/src/modules/pivot/services/__tests__/pivot-threshold.test.ts`.
- **Threshold not reached at this volume.** No learner reaches 300 mastered spoken words in 16 weeks at this volume (the maximum is 4). The threshold path is therefore exercised only at the boundary with an injected threshold equal to each learner's count, not at the production threshold on real volume.
- **Database used for the pivot read only.** The DB leg writes fixture rows and performs one read. The carryover maths runs in memory. No other table is written or read.

## Status

- Commits: none yet. The code and the test file are in the working tree; the commit is held because the repo's commit gate needs the user's own "commit allowed" in chat.
- Not done / limitations: the weighted path and real-learner accuracy are out of scope for this story (see the narrowings).
