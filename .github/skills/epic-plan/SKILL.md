---
name: epic-plan
description: "Phase 1 of the lifecycle: planning an epic — scope, the binding text, the epic README with its story table, one short story doc per story, and a design note only for UI."
user-invocable: true
---

# Phase 1 — Plan an epic

Output is one pack under `docs/epics/epic-NN/`: the epic `README.md` plus one story doc per story, and
a design note only when the epic has UI. Start from `docs/templates/epic-readme-template.md` and
`docs/templates/story-template.md`; a structural change changes the template first.

1. **Read the binding text in both places** — the roadmap row in `docs/planning/epics-25-49.md` and the
   per-epic file under `docs/planning/epics/`. Where they disagree the per-epic file wins; say so.
2. **Re-measure every premise an amendment names.** An audit amendment overrides the epic body, so a
   premise it names is read again from the tree before it is scoped.
3. **Write the README**: goal, scope in/out, seam contracts (the types, routes and events this epic owns),
   the story table, the AC, and each deferral with its receiving epic. One that names no receiver is a gap.
4. **One short story doc per story**: Requirement (statement, AC, rules) in about ten lines. Status is one
   word from the epic vocabulary — `planned`, `in-progress`, `completed`, `parked`, `retired`, `deferred`.
5. **Name the edge cases the stories must survive**: guest, empty, error, loading, offline.
6. **Design note only if the epic has UI**: the component set per surface and each component's state list
   (default, hover, focus-visible, active, disabled, loading, empty, error). Resolve to a spine component
   (`spine://components/{name}`) or spine token first; reuse `src/shared/components` before proposing.

## Exit gate

The owner has approved the scope and, when there is UI, the design. The plan is one commit.

Hand off to `epic-build`.
