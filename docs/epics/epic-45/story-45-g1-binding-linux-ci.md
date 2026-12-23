---
purpose: "Story 45-G1 - the binding-linux CI job (glibc and musl binding load), removed from CI and moved to enhancement by owner decision 3 (gap 2, 45-05 AC5)"
status: deferred
last-verified: 2026-12-22
type: story
---

# Story 45-G1: Linux binding load observed in CI

**Status:** deferred

## Requirement

**As a** platform owner, **I want** the Linux binding load observed on a GitHub runner, **so that** 45-05 AC5 is proven and not only the Windows load.

The `binding-linux` job ran the glibc check on `ubuntu-latest` and the musl check in `node:24-alpine`, using `apps/backend/scripts/verify/binding-load-check.cjs`. Commit `a4412006` had joined it to the `ci` verdict `needs` list.

### Owner decision 3 (2026-12-22)

The owner removed the `binding-linux` job from CI: "binding gate: remove it from CI, we dont need it yet and will cover later". The job, its `needs` entry, its `BINDING` env line and its verdict lines are removed from `.github/workflows/ci.yml`. The `ci` `needs` list is `[changes, static, build, test]`. The check script `apps/backend/scripts/verify/binding-load-check.cjs` is kept.

### Acceptance criteria

The former criteria are moved out of this story's AC, so epic 45 can close. The Linux CI observation is an enhancement to pick up later, not a 45 v1 gap.

- [ ] Moved to enhancement: the `binding-linux` job observed green on a GitHub runner, glibc and musl. Not in 45 v1 scope (owner decision 3).
- [ ] Moved to enhancement: `binding-linux` as a `ci` verdict gate. Removed by owner decision 3.
- [ ] Moved to enhancement: 45 README gap 2 run reference. Gap 2 closes as deferred.

### Rules

- This story edits `.github/` only for the owner-decided removal above.

## Verification

| Command                                                                                                                 | Result                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `node -e "const y=require('js-yaml'); y.load(require('fs').readFileSync('.github/workflows/ci.yml','utf8'))"` (js-yaml) | Parses. Jobs: changes, static, build, test, ci. `ci.needs` = `["changes","static","build","test"]`. |
| Extracted `ci` Verdict `run` script, `bash -n`                                                                          | Syntax OK (exit 0).                                                                                 |
| `npx prettier --check .github/workflows/ci.yml`                                                                         | All matched files use Prettier code style! (exit 0)                                                 |
| `grep -i binding .github/workflows/ci.yml`                                                                              | No matches (exit 1): the job, needs entry, env line and verdict lines are gone.                     |

## Status

- Status: deferred. The job is removed from CI by owner decision 3; the Linux binding load is an enhancement.
- Commit: `ci(epic-45): remove the binding-linux job from CI (moved to enhancement)` (workflow and this story doc only).
- Not done: no GitHub run observes the Linux binding load. The earlier 45-G2 findings remain in `docs/epics/epic-45/`.
