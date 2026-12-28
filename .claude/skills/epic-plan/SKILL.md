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
5. **Search the repo** for each: reuse, build or gap. A gap in a dependency is that dependency's change or a scope
   question, not a local copy.
6. **Impact**: every caller of what is replaced, and what each kind of user sees.
7. **Conflicts**: a default never contradicts a binding reference. That, or a value with no source, is an owner
   question.
8. **Write** README and short story docs; name guest, empty, error, loading and offline; design note only if UI.
9. **Check**: `npm run format:all`, `generate:system-map`, `check`. Every command named exists.

## Exit gate

Owner approval of scope and any design; one plan commit on the branch. Stop where the roadmap says.

Hand off to `epic-build`.
