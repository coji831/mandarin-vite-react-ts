---
name: phase-ship-pr
description: "Phase 6: shipping an epic as one PR — the template, its evidence, and the CI exit gate."
user-invocable: true
---

# Phase 6 — Ship the PR

One PR per epic, not one per story.

1. **Use `.github/PULL_REQUEST_TEMPLATE.md` verbatim**, then fill its placeholders: each command it names and
   the result it returned, plus what you did not run.

## Exit gate

`ci` green — ONE workflow (format, lint, typecheck, build, `test:full`). That no longer means story tests,
design parity, the rule budget or page-anatomy ran: those are parked to `workflow_dispatch` (2026-12-12), and
`quality-gates-tier-2` lists their local commands. Paste those results into the PR.

Hand off to `phase-archive-epic` in a later batch pass.