---
purpose: "Story 45-G2 - Node 24 and CI parity: the gate 22 parity run and the browser leg observed on a runner (named gaps 6 and 9)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 45-G2: Node 24 and CI parity

**Status:** planned

## Requirement

**As a** platform owner, **I want** the parity suite and the browser leg observed on Node 24 in CI, **so that** the FE and BE parity claim of 45 AC2 is proven on the declared runtime.

The root `engines` field declares `node >=24` (`package.json:69`). Epic 45 ran its tests on Node 20.19.4 locally. Gate 22 is `npm run test:parity` (`ci.yml`, the gate 22 step, lines 303-307). The browser leg is `npm run test-storybook --workspace=@mandarin/frontend` (`apps/frontend/package.json:22`), which was not run for 45.

### Acceptance criteria

- [ ] A CI run on Node 24 is observed green for gate 22 (`npm run test:parity`), covering the backend and frontend parity suites.
- [ ] The browser leg (`npm run test-storybook --workspace=@mandarin/frontend`) is observed green on a runner.
- [ ] 45 README named gaps 6 and 9 are updated with the run reference.

### Rules

- Evidence is a CI run, not a local run on another Node version.

## Verification

| Command                                                 | Result  |
| ------------------------------------------------------- | ------- |
| `npm run test:parity`                                   | planned |
| `npm run test-storybook --workspace=@mandarin/frontend` | planned |
| `gh run view <run-id>` for the `ci` run                 | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned. Requires the push.
