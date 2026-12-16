---
name: epic-plan
description: "Phase 1: plan an epic — scope, binding text, the epic README + story docs, a design note for UI epics."
user-invocable: true
---

# Phase 1 — Plan an epic

One pack under `docs/epics/epic-NN/`: the epic `README.md` plus one story doc per story; a UI
epic's design note is the README's `## Design note (UI epics only)` section. Start from
`docs/templates/epic-readme-template.md` and `docs/templates/story-template.md`; a structural change
edits the template first.

1. **Read the binding text in both places** — the roadmap row in `docs/planning/epics-25-49.md` and the
   epic file under `docs/planning/epics/`. The plan-level pre-answers and the epic's
   `## BR pre-answers` settle what they answer — do not ask the owner. On disagreement the
   `Dependencies:` line and the epic file win (clause 8); say so.
2. **Re-measure every premise an amendment names.** An amendment overrides the epic body; read its
   premises again from the tree before scoping.
3. **Write the README**: goal, scope in/out, seam contracts (the types, routes and events this epic owns),
   the story table, the AC, and each deferral closed by an epic number, a named satellite, an `EXP-0x` id
   or the explicit line `not v1`. Anything else is a gap.
4. **One short story doc per story**: Requirement (statement, AC, rules) in about ten lines. Status is one
   word from the epic vocabulary — `planned`, `in-progress`, `completed`, `parked`, `retired`, `deferred`.
5. **Name the edge cases the stories must survive**: guest, empty, error, loading, offline.
6. **Design note (README section) only if the epic has UI**: the component set per surface and each
   component's state list (default, hover, focus-visible, active, disabled, loading, empty, error).
   Resolve to a `@coji831/spine-react` export (`spine://components/{name}`) or spine token first — the
   `src/shared/components` barrel holds only this repo's components; no spine component (audio, ink,
   tokenized text) is a spine change or a scope question, not a local build.

## Exit gate

The owner has approved the scope and, when there is UI, the design. The plan is one commit.

Hand off to `epic-build`.
