---
purpose: "Story 45-G1 - observe the binding-linux CI job (glibc and musl binding load) and decide its place in the ci verdict (gap 2, 45-05 AC5)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 45-G1: Linux binding load observed in CI

**Status:** planned

## Requirement

**As a** platform owner, **I want** the Linux binding load observed on a GitHub runner, **so that** 45-05 AC5 is proven and not only the Windows load.

The job `binding-linux` is at `.github/workflows/ci.yml:316`. It runs the glibc check on `ubuntu-latest` and the musl check in `node:24-alpine`, using `apps/backend/scripts/verify/binding-load-check.cjs`. It is not in the `ci` verdict `needs` list (`needs: [changes, static, build, test]`), so it is informational today.

### Acceptance criteria

- [ ] The branch is pushed (owner allowed push for CI observation) and the `binding-linux` job is observed green on a GitHub runner, for both the glibc and the musl step.
- [ ] The owner decides whether the job joins the `ci` verdict `needs` list. The recommended default is yes, because 45-05 AC5 is a Linux load claim.
- [ ] 45 README named gap 2 is updated with the run reference.

### Rules

- This story edits `.github/` only when the decision in the second criterion is taken. The epic-plan run does not edit `.github/`.

## Verification

| Command                                           | Result  |
| ------------------------------------------------- | ------- |
| `gh run list --workflow ci.yml --branch <branch>` | planned |
| `gh run view <run-id> --job <binding-linux job>`  | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned. Requires the push.
