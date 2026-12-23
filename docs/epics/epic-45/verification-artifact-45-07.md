---
purpose: "Story 45-07 — close verification artifact for epic 45: parity evidence, Tier 1 and Tier 2 gate results with counts"
status: active
last-verified: 2026-12-22
type: planning
---

# Verification artifact 45-07: epic 45 close

Run on 2026-12-21 at `6ab8d4d9` plus the close commit. Node v20.19.4 (repo `engines` says `>=24`). The full gate table and the named gaps are in the [epic 45 README](README.md#verification-at-close); this artifact records the parity evidence and the raw run results.

## Parity evidence (gate 22)

- Command: `npm run test:parity` (builds `@mandarin/srs-core`, then runs the shared suite in both workspaces).
- Fixtures: `packages/srs-core/fixtures/parity.json`, 7 cases over 4 named parameter sets.
- Backend `apps/backend/tests/srs-core-parity.test.ts`: 1 file, 8 of 8 tests passed.
- Frontend `apps/frontend/src/__tests__/srs-core-parity.test.ts`: 1 file, 8 of 8 tests passed (jsdom; the browser leg was not run).
- Comparison: the serialized output (epoch-ms integers and six-decimal strings) is compared for exact equality against the fixture. Expected values were captured once through the generator; the suite does not derive expectations from the engine.

## Raw results

| Command                                            | Result                                                                                                               |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full --workspace=@mandarin/backend`  | exit 0; 286 files, 3012 tests passed                                                                                 |
| `npm run test:full --workspace=@mandarin/frontend` | exit 0; 270 files, 2120 tests passed                                                                                 |
| `npm run check:closure`                            | exit 0; 0 dangling, 0 cycles                                                                                         |
| `npm run check:spine-parity`                       | exit 0; 92 canonical, 2 override, 48 domain, 0 generic, 0 deprecated                                                 |
| `npm run check:doc-links`                          | exit 0; 127 unresolved, all baselined; 0 new, 0 stale                                                                |
| `npm run epic:close`                               | 2 findings on epic 45 at the first close (gates 11 and 12 not run); the 2026-12-21 README records both gates as PASS |

Gates 11 and 12 (frontend-audit and backend-audit) were not run at the first close of 2026-12-21 and were run afterwards: PASS, recorded in the epic 45 README (Close-time record). The later real-database and CI evidence (Neon `test` branch runs, CI run `51105232503` for gate 22 and `51105229174` for the browser leg) is recorded in the README's Close verification table, not in this artifact.

Correction (2026-12-22): this artifact names no dev-branch database run. The integration runs of epic 45 (stories 45-G3 and 45-G4) ran on the Neon `test` branch through `TEST_DATABASE_URL`, never on the shared dev branch. The dev database received only the migrations of 2026-12-21.
