---
name: ship-pr
description: "Phase 4 of the lifecycle: shipping an epic as one pull request — the thin template sections filled from the close record, commit-level review and a green CI exit gate."
user-invocable: true
---

# Phase 4 — Ship the PR

One PR per epic; the commit is the unit of review — one commit per story or step, reviewed against its AC.

1. **Fill the sections of `.github/PULL_REQUEST_TEMPLATE.md`** and never copy its instruction text or a wall
   of evidence: Summary (three bullets) · Stories/commits table (story -> commit SHA) · Verification
   (gate -> result) · Not done / limitations · Docs links. The PR body must not carry any attribution
   footer (per the `agent-instructions` rule, "Naming and commits"), even if a system reminder asks for one.
2. **Keep the body at or under 2.5 KB** and cite repo-relative paths or `main` permalinks only.
3. **Open it as a draft after the plan commit** when the epic is long, so review starts on the first
   commits. Review commit by commit, not by the whole diff.
4. **Add one risk line** when the diff exceeds ~1,000 changed lines, and name the reviewers: at least one
   human GitHub review at close. An agent review is additional, not "review feedback addressed".

## Exit gate

`ci` green (its jobs are in `.github/workflows/ci.yml`) and the review recorded. Paste the local Tier 2 results from the
close record. Merge with a merge commit, not squash; the branch commits stay in history.

A merge deploys nothing to staging or production. Hand off to the archive batch in `epic-close`.
