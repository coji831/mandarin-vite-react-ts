---
purpose: "Branch strategy, PR naming and the pointer to the commit-message rule"
status: active
last-verified: 2026-12-16
type: convention
audience: all
---

# Branch Strategy and Git Workflow

**Last Updated:** December 16, 2026  
**Purpose:** Branch management strategy, PR naming, and a link to the commit-message rule  
**Audience:** All developers

## Branches and PRs

1. **One branch per epic**: `epic-<num>-<slug>`, cut from `main`. Short-lived work may use `feature/<slug>`,
   `fix/<slug>` or `docs/<slug>`.
2. **One commit per story or step** on the branch: the epic plan is one commit, each story is one commit
   (code + tests + story doc together), the epic close is one commit. Review fixes are amended into the
   commit they belong to before it lands — there are no follow-up fix commits.
3. **One PR per epic**: the epic is reviewed and merged as one unit, and the commit is the review unit
   inside it. Open the PR as a draft after the plan commit when review can start early.
4. After review, the epic branch is merged into `main` with a **merge commit** (`gh pr merge --merge`),
   keeping the branch's one-commit-per-step history; the PR title is the merge commit title. Squash is
   not used. The epic branch is deleted after the merge.

## Commit messages

The rule, its scope and its examples live in one place: the
[commit message template](../../templates/commit-message-template.md), enforced by gate 21
(`npm run check:commit-message`). Do not keep a second copy of the type list here.

## PR naming

- **Epic-level:** `EPIC-X: <short epic summary>`
- **Story-level:** `[EPIC-X] Story X.Y: <short description>`

Conventional Commits `<type>(<scope>): <summary>` applies to **commits**, not to the PR title.

The PR body is filled from the sections of the
[pull request template](../../../.github/PULL_REQUEST_TEMPLATE.md)
— one PR per epic, and a body of 2.5 KB or less.

## Resources

- [Commit message template](../../templates/commit-message-template.md)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [Project Workflow Guide](../operations/workflow.md)
