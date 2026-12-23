---
purpose: "Story 45-G2 - Node 24 and CI parity: the gate 22 parity run and the browser leg observed on a runner (named gaps 6 and 9)"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 45-G2: Node 24 and CI parity

**Status:** completed (2026-12-22): AC1 and AC2 observed green on runs at head `f8572320`; AC3 recorded in the 45 README

## Requirement

**As a** platform owner, **I want** the parity suite and the browser leg observed on Node 24 in CI, **so that** the FE and BE parity claim of 45 AC2 is proven on the declared runtime.

The root `engines` field declares `node >=24` (`package.json:69`). Epic 45 ran its tests on Node 20.19.4 locally. Gate 22 is `npm run test:parity` (`ci.yml`, the gate 22 step, lines 303-307). The browser leg is `npm run test-storybook --workspace=@mandarin/frontend` (`apps/frontend/package.json:22`), which was not run for 45 at its close.

### Acceptance criteria

- [x] A CI run on Node 24 is observed green for gate 22 (`npm run test:parity`), covering the backend and frontend parity suites. Run `51105232503` (CI Quality Gates, `pull_request`, head `f8572320dc22885d38bcd733f14371ed5facf101`): job `test`, step "Parity gate (srs-core, gate 22)" success. The `test` job runs `node-version: 24`.
- [x] The browser leg (`npm run test-storybook --workspace=@mandarin/frontend`) is observed green on a runner. Run `51105229174` (Storybook Checks, `workflow_dispatch`, head `f8572320dc22885d38bcd733f14371ed5facf101`): job `storybook`, step "Run npm run test-storybook --workspace=@mandarin/frontend" success. This is a dispatched run on the branch, not a PR-triggered check, because `storybook-checks.yml` is dispatch-only.
- [x] 45 README named gaps 6 and 9 are updated with the run reference (done in `docs/epics/epic-45/README.md`, named gaps 6 and 9, and in its Verification at close table).

### Rules

- Evidence is a CI run, not a local run on another Node version.

## Verification

| Command                                               | Result                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `grep -n "node-version" .github/workflows/ci.yml`     | Lines 167, 252, 286, 328: `node-version: 24` in static, build, test and binding-linux (the binding-linux job was removed in `293f8689`). No job uses another version.                                                                                                                                                    |
| `grep -n -A4 "engines" package.json`                  | Lines 68-70: `"node": ">=24"`. This is the source of truth; there is no `.nvmrc` or `.node-version`.                                                                                                                                                                                                                     |
| `node -v` (local shell)                               | `v20.19.4`. Below the declared engine, so local runs are not evidence for AC1 or AC2.                                                                                                                                                                                                                                    |
| `grep -n "test-storybook" apps/frontend/package.json` | Line 22: `"test-storybook": "vitest run --project storybook"`. The script exists; nothing was invented.                                                                                                                                                                                                                  |
| `grep -n "test:parity" package.json`                  | Line 61: exists (gate 22).                                                                                                                                                                                                                                                                                               |
| `gh run view 51105232503 --json jobs`                 | CI Quality Gates, `pull_request`, conclusion `success`; job `test` step "Parity gate (srs-core, gate 22)" `success`.                                                                                                                                                                                                     |
| `gh run view 51105229174 --json jobs`                 | Storybook Checks, `workflow_dispatch`, conclusion `success`; job `storybook` step "Run npm run test-storybook --workspace=@mandarin/frontend" `success`.                                                                                                                                                                 |
| CI run on the current epic head `21078447`            | CI Quality Gates run `51114583139` (head `21078447`, `pull_request`) concluded `success` (`gh run view 51114583139 --json conclusion`, re-checked 2026-12-23); it was recorded as in progress at the 2026-12-22 close. Not cited as evidence; the ticks above rest on the `f8572320` runs. Recorded in the close report. |

## Status

- Commits: doc-only commit `docs(epic-45): record 45-G2 Node 24 CI parity findings` (`f8572320`); the workflow changes after it are `293f8689` (binding-linux removed; the storybook and gate 22 steps are not changed by it).
- Landed: the Node source-of-truth check. CI runs Node 24 in every job and `engines` declares `>=24`, so there is no CI mismatch. The only mismatch is local: the shell runs Node 20.19.4, which is below the declared engine.
- Closed 2026-12-22 on observed green runs (above). No ENH-45-STORYBOOK-PARITY is needed, because the browser leg is green.
- Limitation: the `storybook` run is a dispatch, not a PR run. The parity gate run is a PR run at `f8572320`. A later push does not re-observe either leg; a future regression is caught by the PR `test` job for gate 22 and by a dispatch for the browser leg.
