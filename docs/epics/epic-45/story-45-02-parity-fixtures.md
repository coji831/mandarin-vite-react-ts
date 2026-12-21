---
purpose: "Story 45-02 — fixed JSON parity fixtures for srs-core, one Vitest suite run by BE and FE with exact equality, and a new Tier 2 gate row added through add-a-gate"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 45-02: Parity fixtures and the Tier 2 gate

**Status:** completed

## Requirement

**As a** maintainer, **I want** fixed deterministic fixtures that both the backend and the frontend run through `srs-core`, **so that** a divergence between the two engines fails CI.

Context: the binding text's AC2 (T16 parity). The fixtures live in `packages/srs-core`; epic 32's own T16 anchor is separate and needs nothing from this story.

### Acceptance criteria

- [x] Fixed JSON fixtures in `packages/srs-core` cover all four `SrsState` values, each rating (`again`, `good`, `easy`), lapses, and the `requestRetention` bounds. Verify: fixture file count and coverage listed in the test output.
- [x] One Vitest suite imports the same fixtures and runs in both `apps/backend` and `apps/frontend`. Verify: both workspaces run the suite and pass.
- [x] Comparison is exact equality on every output field, with `now` supplied by the fixture (server-anchored). Verify: a deliberately perturbed fixture fails the suite (checked once, then reverted).
- [x] A new Tier 2 gate row is added with `add-a-gate` and runs in CI on every `srs-core` change. Verify: the gate's npm script runs locally and in the workflow.

### Rules

- `decision: recommendation taken, 2026-12-21` — exact-equality parity on same-engine fixtures (not tolerance-based).
- Fixtures are data; the suite never generates expected values from the code under test.
- The gate row goes in through `add-a-gate`, never a hand-edited gate list.

## Verification

| Command                                                                               | Result                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:parity` (gate 22: builds `@mandarin/srs-core`, then the BE and FE legs) | pass; BE 8/8 and FE 8/8 on the same fixture file (7 cases + 1 coverage check)                                                                                                                                             |
| Coverage check inside the suite                                                       | pass: states 0-3 (New from the initial card, Learning, Review, Relearning); grades `again`, `good`, `easy`; a step with `lapses` 1; retention 0.85 and 0.90 accepted; 0.84 and 0.91 rejected with `InvalidRetentionError` |
| Perturbation: one fixture `due` moved by 1 ms, `npm run test:parity` (BE leg)         | red: `good-good-good-0.90` fails; fixture restored from a copy, BE leg back to 8/8                                                                                                                                        |
| `npm run check:solar-parity`                                                          | pass (gate 22 resolves and is runnable by a governed run)                                                                                                                                                                 |
| `npm run check:gate-liveness`                                                         | pass: 13/13 check scripts accounted for, 4/4 probes read                                                                                                                                                                  |
| `npm run format:check` (gate 1)                                                       | pass                                                                                                                                                                                                                      |
| `npm run lint` (gate 2)                                                               | 0 errors (32 pre-existing warnings)                                                                                                                                                                                       |
| `npm run lint:css --workspace=@mandarin/frontend` (gate 3)                            | 0 errors (6 pre-existing warnings)                                                                                                                                                                                        |
| `npm run build` (gate 4)                                                              | pass (after the frontend test tsconfig fix below)                                                                                                                                                                         |
| `npm run typecheck --workspace=@mandarin/backend` (gate 10)                           | pass                                                                                                                                                                                                                      |
| `npm test` (gate 5, changed scope)                                                    | pass: 10 files / 100 tests (backend), 3 / 82 and 1 / 16 (frontend and shared suites)                                                                                                                                      |
| `npm run check:commit-message` (gate 21)                                              | see the commit's own run in the close record; run after this commit lands                                                                                                                                                 |

## Status

- Commit: `fd52ae6a`.
- Landed: `packages/srs-core/fixtures/parity.json` (7 cases, four named parameter sets, expected outputs as epoch-ms integers and six-decimal strings); `src/parity.ts` (`runParityCase`, the one runner and serializer, exported from the package barrel); `test/parity.suite.ts` (the one suite, `defineParitySuite`); a thin leg in each workspace (`apps/backend/tests/srs-core-parity.test.ts`, `apps/frontend/src/__tests__/srs-core-parity.test.ts`); `scripts/generate-parity-fixtures.mjs` (regenerates the `expect` blocks, run by hand); root `test:parity` and per-workspace `test:parity` scripts; gate row 22 in `quality-gates`; solar command `test_parity`; `packages` class in `gates-changed` runs the gate; a CI step in the test job.
- Expected values were captured once by running the engine through the generator. The suite never derives an expectation from the engine; it compares the serialized output to the fixture.
- Deviations:
  - Serialization is `toFixed(6)` on non-integer numbers, so the exact-equality comparison is on the fixed-precision strings. A drift below 1e-6 is not visible to the gate. This follows the story's "fixed-precision numbers" wording; it is not a tolerance.
  - `packages/srs-core/src` relative imports now carry `.js` extensions. The 45-01 build emitted extensionless specifiers that plain Node ESM cannot resolve, so the generator could not run.
  - Root `postinstall` also builds `@mandarin/srs-core`, so `dist` exists after `npm ci` (CI's test job runs no build before `test:full`).
  - `apps/frontend/tsconfig.test.json` lists the shared suite and fixture. Its composite project rejected them with TS6307 otherwise.
  - `@mandarin/srs-core` is declared as a dependency of `apps/backend` and `apps/frontend`.
- Not done / limitations:
  - The browser test environment (the storybook Vitest project, Chromium) was not run, so cross-engine drift between Node and a browser is unverified. The FE leg ran under jsdom, in Node.
  - The CI step and the `postinstall` change were not observed on a GitHub runner; they are wired in the workflow file only.
  - Tier 2 gates other than 22 were not run; this story's close does not require them.
