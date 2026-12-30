---
name: epic-plan
description: "Phase 1: plan an epic — scope, binding text, the epic README + story docs, a design note for UI epics."
user-invocable: true
---

# Phase 1 — Plan an epic

One pack under `docs/epics/epic-NN/`, from `docs/templates/` (`epic-readme-template.md`, `story-template.md`;
a structural change edits the template). Keep one epic's screens, routes, gaps and decisions out of this skill.

1. **Ready**: `npm run epic:ready -- NN`. BLOCKED → stop: no plan, no branch.
2. **Branch** before writing: `epic-<num>-<slug>` from `origin/main`.
3. **Sources**: the epic file, its roadmap (`docs/planning/epics-*.md`) and every reference they name. The
   `Dependencies:` line and epic file win (clause 8). Re-read amended premises.
4. **Requirements**: open each referenced item; record behaviour, text, controls, states, and each value's source.
5. **Search the repo** for each, then mark it build, stub or blocked. A stub names what unblocks it; stored data
   that can serve it now means build. A gap in a dependency is that dependency's change or a scope question.
6. **Data**: for each value read or written, the endpoint, fields, storage or migration, guard, limit and expiry.
7. **Impact**: every caller of what is replaced, and what each kind of user sees.
8. **Conflicts**: a default never contradicts a binding reference. That, or a value with no source, is an owner
   question.
9. **Write** README and short story docs; say how a flow repeats over several items; name guest, new account,
   empty, error, loading, offline and stale saved data; design note only if UI.
10. **Check**: `npm run format:all`, `generate:system-map`, `check`. Every command named exists.

## Exit gate

`references/plan-checks.md` done; no open owner question; owner approval of scope and any design; one plan commit on the branch. Stop where the roadmap says.

Hand off to `epic-build`.
