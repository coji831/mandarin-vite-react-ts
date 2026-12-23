---
purpose: "Story 45-G2 - Node 24 and CI parity: the gate 22 parity run and the browser leg observed on a runner (named gaps 6 and 9)"
status: in-progress
last-verified: 2026-12-22
type: story
---

# Story 45-G2: Node 24 and CI parity

**Status:** in-progress

## Requirement

**As a** platform owner, **I want** the parity suite and the browser leg observed on Node 24 in CI, **so that** the FE and BE parity claim of 45 AC2 is proven on the declared runtime.

The root `engines` field declares `node >=24` (`package.json:69`). Epic 45 ran its tests on Node 20.19.4 locally. Gate 22 is `npm run test:parity` (`ci.yml`, the gate 22 step, lines 303-307). The browser leg is `npm run test-storybook --workspace=@mandarin/frontend` (`apps/frontend/package.json:22`), which was not run for 45.

### Acceptance criteria

- [ ] A CI run on Node 24 is observed green for gate 22 (`npm run test:parity`), covering the backend and frontend parity suites. (pending CI observation)
- [ ] The browser leg (`npm run test-storybook --workspace=@mandarin/frontend`) is observed green on a runner. (pending CI observation)
- [ ] 45 README named gaps 6 and 9 are updated with the run reference. (pending CI observation)

### Rules

- Evidence is a CI run, not a local run on another Node version.

## Verification

| Command                                                 | Result                                                                                                                               |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `grep -n "node-version" .github/workflows/ci.yml`       | Lines 167, 252, 286, 328: `node-version: 24` in static, build, test and binding-linux. No job uses another version.                  |
| `grep -n -A4 "engines" package.json`                    | Lines 68-70: `"node": ">=24"`. This is the source of truth; there is no `.nvmrc` or `.node-version`.                                 |
| `node -v` (local shell)                                 | `v20.19.4`. Below the declared engine, so local runs are not evidence for AC1 or AC2.                                                |
| `grep -n "test-storybook" apps/frontend/package.json`   | Line 22: `"test-storybook": "vitest run --project storybook"`. The script exists; nothing was invented.                              |
| `grep -n "test:parity" package.json`                    | Line 61: exists (gate 22).                                                                                                           |
| `npm run test:parity`                                   | pending CI observation                                                                                                               |
| `npm run test-storybook --workspace=@mandarin/frontend` | pending CI observation. `storybook-checks.yml` is `workflow_dispatch` only (parked 2026-12-12), so no automatic run covers this leg. |
| `gh run view <run-id>` for the `ci` run                 | pending CI observation                                                                                                               |

## Status

- Commits: doc-only commit `docs(epic-45): record 45-G2 Node 24 CI parity findings`. No workflow change was needed.
- Landed: the Node source-of-truth check. CI runs Node 24 in every job and `engines` declares `>=24`, so there is no CI mismatch. The only mismatch is local: the shell runs Node 20.19.4, which is below the declared engine. The browser-leg command exists in `apps/frontend/package.json`.
- Not done / limitations: no CI run has been observed. The parity gate runs in the `test` job of `ci.yml` only on a PR run. The browser leg runs only if the coordinator dispatches `storybook-checks.yml` on the pushed branch, which also runs `build-storybook`, `check:registry-stories` and `lint:css`, not only `test-storybook`.
